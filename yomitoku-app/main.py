"""
Yomitoku OCRアプリケーション - FastAPIバックエンド
日本語文書画像をOCR処理するWebアプリケーション
"""

from fastapi import FastAPI, File, UploadFile, HTTPException, Form
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import os
import shutil
import json
from pathlib import Path
from typing import Optional
import uuid
from datetime import datetime
import traceback
import asyncio
from concurrent.futures import ThreadPoolExecutor

# Yomitokuのインポート
try:
    from yomitoku import DocumentAnalyzer
    YOMITOKU_AVAILABLE = True
except ImportError:
    YOMITOKU_AVAILABLE = False
    print("警告: yomitokuがインストールされていません。pip install yomitoku を実行してください。")

# ThreadPoolExecutorの作成
executor = ThreadPoolExecutor(max_workers=2)

# FastAPIアプリケーションの初期化
app = FastAPI(
    title="Yomitoku OCR API",
    description="日本語文書OCRシステム",
    version="1.0.0"
)

# CORS設定（開発環境用）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ディレクトリ設定
BASE_DIR = Path(__file__).resolve().parent
UPLOAD_DIR = BASE_DIR / "uploads"
RESULTS_DIR = BASE_DIR / "results"
STATIC_DIR = BASE_DIR / "static"

# ディレクトリの作成
UPLOAD_DIR.mkdir(exist_ok=True)
RESULTS_DIR.mkdir(exist_ok=True)
STATIC_DIR.mkdir(exist_ok=True)

# 静的ファイルの配信
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")

# アップロード可能なファイル形式
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".pdf"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

def check_file_extension(filename: str) -> bool:
    """ファイル拡張子のチェック"""
    return Path(filename).suffix.lower() in ALLOWED_EXTENSIONS

def generate_unique_id() -> str:
    """ユニークなIDを生成"""
    return f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}"


@app.get("/")
async def root():
    """ルートエンドポイント - HTMLを返す"""
    index_file = STATIC_DIR / "index.html"
    if index_file.exists():
        return FileResponse(index_file)
    return {"message": "Yomitoku OCR API is running"}


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """
    画像ファイルのアップロード

    Args:
        file: アップロードされた画像ファイル

    Returns:
        アップロードされたファイルの情報
    """
    # ファイル名のチェック
    if not file.filename:
        raise HTTPException(status_code=400, detail="ファイル名が無効です")

    # 拡張子のチェック
    if not check_file_extension(file.filename):
        raise HTTPException(
            status_code=400,
            detail=f"サポートされていないファイル形式です。対応形式: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # ファイルサイズのチェック
    file_content = await file.read()
    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail=f"ファイルサイズが大きすぎます（最大: {MAX_FILE_SIZE // (1024*1024)}MB）"
        )

    # ユニークなファイル名を生成
    unique_id = generate_unique_id()
    file_extension = Path(file.filename).suffix
    unique_filename = f"{unique_id}{file_extension}"
    file_path = UPLOAD_DIR / unique_filename

    # ファイルを保存
    try:
        with open(file_path, "wb") as f:
            f.write(file_content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"ファイル保存エラー: {str(e)}")

    return JSONResponse({
        "status": "success",
        "file_id": unique_id,
        "filename": file.filename,
        "file_path": str(file_path),
        "file_size": len(file_content)
    })


@app.post("/api/ocr")
async def process_ocr(
    file_id: str = Form(...),
    output_format: str = Form("markdown"),
    use_lite: bool = Form(False),
    visualize: bool = Form(False),
    extract_figures: bool = Form(False)
):
    """
    OCR処理の実行

    Args:
        file_id: アップロードされたファイルのID
        output_format: 出力形式 (markdown, text, html, json)
        use_lite: 軽量モデルを使用するか
        visualize: レイアウト解析を可視化するか
        extract_figures: 図表を抽出するか

    Returns:
        OCR処理結果
    """
    # Yomitokuの利用可能性チェック
    if not YOMITOKU_AVAILABLE:
        raise HTTPException(
            status_code=500,
            detail="Yomitokuがインストールされていません。pip install yomitoku を実行してください。"
        )

    # アップロードされたファイルを検索
    upload_files = list(UPLOAD_DIR.glob(f"{file_id}*"))
    if not upload_files:
        raise HTTPException(status_code=404, detail="ファイルが見つかりません")

    input_file = upload_files[0]

    # 出力ディレクトリの作成
    output_dir = RESULTS_DIR / file_id
    output_dir.mkdir(exist_ok=True)

    # OCR処理の実行
    try:
        # DocumentAnalyzerの初期化
        # configs引数は必須（空の辞書でOK）
        analyzer = DocumentAnalyzer(
            configs={},
            visualize=visualize,
            device="cpu"  # GPU使用の場合は "cuda"、Apple Siliconの場合は "mps"
        )
        print(f"DocumentAnalyzer initialized successfully")

        # 画像の読み込み
        print(f"Processing file: {input_file}")

        # PDFまたは画像の読み込み
        if str(input_file).lower().endswith('.pdf'):
            from yomitoku.data.functions import load_pdf
            imgs = load_pdf(str(input_file))
            if not imgs or len(imgs) == 0:
                raise Exception("PDFの読み込みに失敗しました")
            img = imgs[0]
            print(f"PDF loaded successfully, {len(imgs)} page(s)")
        else:
            import cv2
            img = cv2.imread(str(input_file))
            if img is None:
                raise Exception(f"画像ファイルの読み込みに失敗しました: {input_file}")
            print(f"Image loaded successfully, shape: {img.shape}")

        # OCR処理の実行（非同期イベントループ内で同期コードを実行）
        print("Starting OCR processing...")

        # run_in_executorを使用して別スレッドで実行
        loop = asyncio.get_event_loop()
        results, ocr_vis, layout_vis = await loop.run_in_executor(
            executor,
            analyzer,
            img
        )
        print(f"OCR processing completed successfully. Results type: {type(results)}")

        # 可視化画像の保存
        if visualize and ocr_vis is not None:
            try:
                import cv2
                # OCR可視化画像の保存
                ocr_vis_path = output_dir / f"{file_id}_ocr_vis.jpg"
                cv2.imwrite(str(ocr_vis_path), ocr_vis)
                print(f"OCR visualization saved: {ocr_vis_path}")

                # レイアウト可視化画像の保存
                if layout_vis is not None:
                    layout_vis_path = output_dir / f"{file_id}_layout_vis.jpg"
                    cv2.imwrite(str(layout_vis_path), layout_vis)
                    print(f"Layout visualization saved: {layout_vis_path}")
            except Exception as vis_error:
                print(f"可視化保存エラー: {vis_error}")

        # 図表の抽出（yomitokuが提供する場合）
        if extract_figures:
            try:
                figure_dir = output_dir / "figures"
                figure_dir.mkdir(exist_ok=True)

                # resultsオブジェクトに図表情報がある場合
                if hasattr(results, 'figures') and results.figures:
                    import cv2
                    for i, fig in enumerate(results.figures):
                        if hasattr(fig, 'image'):
                            fig_path = figure_dir / f"figure_{i+1}.png"
                            cv2.imwrite(str(fig_path), fig.image)
                        elif hasattr(fig, 'bbox'):
                            # bboxから切り出し
                            bbox = fig.bbox
                            x1, y1, x2, y2 = map(int, bbox)
                            cropped = img[y1:y2, x1:x2]
                            fig_path = figure_dir / f"figure_{i+1}.png"
                            cv2.imwrite(str(fig_path), cropped)
                    print(f"Extracted {len(results.figures)} figures")
            except Exception as fig_error:
                print(f"図表抽出エラー: {fig_error}")

    except Exception as e:
        error_detail = f"OCR処理エラー: {str(e)}\n{traceback.format_exc()}"
        print(error_detail)
        raise HTTPException(status_code=500, detail=f"OCR処理エラー: {str(e)}")

    # 結果ファイルの取得
    result_files = {}

    # resultsオブジェクトから直接テキストとHTMLを取得
    try:
        # 結果の形式を確認
        print(f"Results type: {type(results)}")
        print(f"Results attributes: {[attr for attr in dir(results) if not attr.startswith('_')]}")

        # HTML形式の取得（yomitokuのto_htmlメソッドを使用）
        html_path = output_dir / f"{file_id}.html"
        try:
            # imgを渡してHTMLを生成
            results.to_html(str(html_path), img=img)
            with open(html_path, "r", encoding="utf-8") as f:
                html_content = f.read()
            result_files["html"] = html_content
            print(f"HTML generated successfully: {html_path}")
        except Exception as html_error:
            print(f"to_html error: {html_error}")

        # テキスト/Markdown形式の取得
        text_content = ""
        markdown_content = ""

        # to_markdownメソッドを試行
        if hasattr(results, 'to_markdown'):
            try:
                markdown_content = results.to_markdown()
                text_content = markdown_content
            except Exception as md_error:
                print(f"to_markdown error: {md_error}")

        # textプロパティを試行
        if not text_content and hasattr(results, 'text'):
            text_content = results.text

        # blocksから構築
        if not text_content and hasattr(results, 'blocks'):
            text_parts = []
            for block in results.blocks:
                if hasattr(block, 'text'):
                    text_parts.append(block.text)
                elif hasattr(block, 'content'):
                    text_parts.append(str(block.content))
            text_content = "\n\n".join(text_parts)

        # 文字列変換
        if not text_content:
            text_content = str(results)

        result_files["text"] = text_content

        # Markdownファイルの保存
        if not markdown_content:
            markdown_content = text_content

        md_path = output_dir / f"{file_id}.md"
        with open(md_path, "w", encoding="utf-8") as f:
            f.write(markdown_content)
        result_files["markdown"] = markdown_content

        # JSON形式（構造化データ）
        json_data = {
            "text": text_content,
            "file_id": file_id,
            "timestamp": datetime.now().isoformat(),
            "blocks": []
        }

        # ブロック情報を追加
        if hasattr(results, 'blocks'):
            for i, block in enumerate(results.blocks):
                block_data = {"index": i}
                if hasattr(block, 'text'):
                    block_data["text"] = block.text
                if hasattr(block, 'bbox'):
                    try:
                        block_data["bbox"] = list(block.bbox)
                    except:
                        block_data["bbox"] = str(block.bbox)
                if hasattr(block, 'type'):
                    block_data["type"] = str(block.type)
                if hasattr(block, 'category'):
                    block_data["category"] = str(block.category)
                json_data["blocks"].append(block_data)

        json_path = output_dir / f"{file_id}.json"
        with open(json_path, "w", encoding="utf-8") as f:
            json.dump(json_data, f, ensure_ascii=False, indent=2)
        result_files["json"] = json_data
        print(f"JSON saved: {json_path}")

    except Exception as e:
        print(f"結果ファイル生成エラー: {e}")
        print(traceback.format_exc())

    # 保存されたファイルからも読み込みを試行
    try:
        # Markdownファイル
        md_files = list(output_dir.glob("*.md"))
        if md_files and "markdown" not in result_files:
            with open(md_files[0], "r", encoding="utf-8") as f:
                result_files["markdown"] = f.read()

        # JSONファイル
        json_files = list(output_dir.glob("*.json"))
        if json_files and "json" not in result_files:
            with open(json_files[0], "r", encoding="utf-8") as f:
                result_files["json"] = json.load(f)

        # HTMLファイル
        html_files = list(output_dir.glob("*.html"))
        if html_files and "html" not in result_files:
            with open(html_files[0], "r", encoding="utf-8") as f:
                result_files["html"] = f.read()

        # テキストファイル
        txt_files = list(output_dir.glob("*.txt"))
        if txt_files and "text" not in result_files:
            with open(txt_files[0], "r", encoding="utf-8") as f:
                result_files["text"] = f.read()
    except Exception as e:
        print(f"ファイル読み込みエラー: {e}")

    # 可視化画像（OCRとレイアウト両方をチェック）
    vis_images = (
        list(output_dir.glob("*_ocr_vis.jpg")) +
        list(output_dir.glob("*_layout_vis.jpg")) +
        list(output_dir.glob("*_vis.png")) +
        list(output_dir.glob("*_vis.jpg"))
    )
    if vis_images:
        # OCR可視化を優先
        result_files["visualization"] = f"/api/download/{file_id}/{vis_images[0].name}"

    # 図表ファイル
    figure_dir = output_dir / "figures"
    if figure_dir.exists():
        figures = [f.name for f in figure_dir.glob("*.png")]
        if figures:
            result_files["figures"] = figures

    if not result_files:
        raise HTTPException(status_code=500, detail="処理結果が見つかりません")

    return JSONResponse({
        "status": "success",
        "file_id": file_id,
        "results": result_files,
        "output_format": output_format
    })


@app.get("/api/download/{file_id}/{filename}")
async def download_file(file_id: str, filename: str):
    """
    処理結果のダウンロード

    Args:
        file_id: ファイルID
        filename: ダウンロードするファイル名

    Returns:
        ファイル
    """
    file_path = RESULTS_DIR / file_id / filename

    # figuresディレクトリもチェック
    if not file_path.exists():
        file_path = RESULTS_DIR / file_id / "figures" / filename

    if not file_path.exists():
        raise HTTPException(status_code=404, detail="ファイルが見つかりません")

    return FileResponse(
        file_path,
        filename=filename,
        media_type="application/octet-stream"
    )


@app.delete("/api/cleanup/{file_id}")
async def cleanup_files(file_id: str):
    """
    ファイルのクリーンアップ

    Args:
        file_id: ファイルID

    Returns:
        削除結果
    """
    deleted_files = []

    # アップロードファイルの削除
    upload_files = list(UPLOAD_DIR.glob(f"{file_id}*"))
    for file in upload_files:
        file.unlink()
        deleted_files.append(str(file))

    # 結果ディレクトリの削除
    result_dir = RESULTS_DIR / file_id
    if result_dir.exists():
        shutil.rmtree(result_dir)
        deleted_files.append(str(result_dir))

    return JSONResponse({
        "status": "success",
        "deleted_files": deleted_files
    })


@app.get("/api/health")
async def health_check():
    """ヘルスチェック"""
    return {"status": "healthy", "service": "Yomitoku OCR API"}


if __name__ == "__main__":
    import uvicorn

    print("=" * 60)
    print("Yomitoku OCRアプリケーション起動中...")
    print("=" * 60)
    print(f"アクセスURL: http://localhost:8000")
    print(f"ドキュメント: http://localhost:8000/docs")
    print("=" * 60)

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
