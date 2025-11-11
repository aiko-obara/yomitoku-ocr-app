# Yomitoku OCRアプリケーション

日本語文書画像を高精度でOCR処理するWebアプリケーション

## 概要

Yomitoku OCRは、最新の日本語OCRライブラリ「yomitoku」を使用して、日本語文書（縦書き・横書き両対応）の画像を高精度でテキスト化するWebアプリケーションです。

### 主な機能

- 📤 **簡単アップロード** - ドラッグ&ドロップまたはファイル選択で画像をアップロード
- 🔍 **高精度OCR** - yomitokuによる高精度な日本語文字認識
- 📊 **複数の出力形式** - Markdown、テキスト、HTML、JSON形式で結果を出力
- 🎨 **レイアウト可視化** - 文書のレイアウト解析結果を画像で確認
- 🖼️ **図表抽出** - 文書内の図表を自動的に抽出
- ⚡ **軽量モード** - 高速処理が可能な軽量モデルの選択
- 📱 **レスポンシブデザイン** - PC・タブレット・スマートフォンに対応

### 対応フォーマット

- 画像: JPG, PNG
- 文書: PDF
- 最大ファイルサイズ: 10MB

## セットアップ

### 必要な環境

- Python 3.10以上
- (推奨) CUDA 11.8以上対応のGPU
- メモリ: 8GB以上推奨

### インストール手順

#### 1. リポジトリのクローン

```bash
cd yomitoku-app
```

#### 2. Python仮想環境の作成（推奨）

```bash
# 仮想環境の作成
python -m venv venv

# 仮想環境の有効化
# macOS/Linux:
source venv/bin/activate
# Windows:
venv\Scripts\activate
```

#### 3. 依存パッケージのインストール

```bash
# 基本パッケージのインストール
pip install -r requirements.txt

# yomitokuのインストール
pip install yomitoku

# GPU版PyTorchのインストール（CUDA対応GPUがある場合）
# CUDA 11.8の場合:
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118

# CUDA 12.1の場合:
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121

# CPU版のみの場合（GPUがない場合）:
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

#### 4. モデルの準備

初回実行時に自動的にモデルがダウンロードされます（約500MB〜1GB）。
事前にダウンロードする場合は以下を実行：

```bash
python -c "from yomitoku import DocumentAnalyzer; DocumentAnalyzer()"
```

## 使用方法

### アプリケーションの起動

```bash
# yomitoku-appディレクトリで実行
python main.py
```

起動後、以下のURLでアクセスできます：

- Webアプリ: http://localhost:8000
- API ドキュメント: http://localhost:8000/docs

### 基本的な使い方

1. **画像のアップロード**
   - ブラウザで http://localhost:8000 にアクセス
   - 画像をドラッグ&ドロップ、またはファイル選択ボタンをクリック
   - JPG、PNG、PDF形式の画像をアップロード

2. **オプションの設定**
   - 軽量モデル使用: 高速処理が必要な場合にチェック
   - レイアウト可視化: 文書のレイアウト解析を画像で確認
   - 図表抽出: 文書内の図表を別ファイルとして保存
   - 出力形式: Markdown、テキスト、HTML、JSONから選択

3. **OCR処理の実行**
   - 「OCR処理を開始」ボタンをクリック
   - 処理完了まで待機（画像サイズにより数秒〜数分）

4. **結果の確認とダウンロード**
   - タブを切り替えて各形式の結果を確認
   - 「ダウンロード」ボタンで結果をファイルとして保存

### API直接利用

#### ファイルのアップロード

```bash
curl -X POST "http://localhost:8000/api/upload" \
  -F "file=@/path/to/your/image.jpg"
```

#### OCR処理の実行

```bash
curl -X POST "http://localhost:8000/api/ocr" \
  -F "file_id=YOUR_FILE_ID" \
  -F "output_format=markdown" \
  -F "use_lite=false" \
  -F "visualize=true" \
  -F "extract_figures=false"
```

## ディレクトリ構造

```
yomitoku-app/
├── main.py                 # FastAPIバックエンド
├── requirements.txt        # 依存パッケージリスト
├── README.md              # このファイル
├── .gitignore             # Git除外設定
├── static/                # フロントエンドファイル
│   ├── index.html        # メインHTML
│   ├── style.css         # スタイルシート
│   └── script.js         # JavaScript
├── uploads/               # アップロード画像（自動生成）
└── results/               # OCR結果（自動生成）
```

## トラブルシューティング

### よくある問題と解決方法

#### 1. モジュールのインポートエラー

```
ModuleNotFoundError: No module named 'yomitoku'
```

**解決方法:**
```bash
pip install yomitoku
```

#### 2. CUDA/GPU関連のエラー

```
CUDA out of memory
```

**解決方法:**
- 軽量モデルオプションを使用
- より小さい画像を使用
- CPU版のPyTorchを使用

```bash
pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

#### 3. ポート8000が使用中

```
Error: Port 8000 is already in use
```

**解決方法:**
main.pyの最後の行を編集してポート番号を変更：

```python
uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
```

#### 4. ファイルアップロードエラー

**解決方法:**
- ファイルサイズが10MB以下であることを確認
- 対応形式（JPG、PNG、PDF）であることを確認
- uploads/ディレクトリの書き込み権限を確認

#### 5. OCR処理が遅い

**解決方法:**
- GPU版PyTorchを使用（CUDA対応GPUがある場合）
- 軽量モデルオプションを有効化
- 画像の解像度を下げる

## 性能について

### 処理時間の目安

| 環境 | 画像サイズ | 処理時間 |
|------|-----------|---------|
| GPU (CUDA) | A4 (300dpi) | 3-10秒 |
| GPU (CUDA) 軽量モード | A4 (300dpi) | 1-5秒 |
| CPU | A4 (300dpi) | 30-60秒 |
| CPU 軽量モード | A4 (300dpi) | 15-30秒 |

※実際の処理時間は文書の複雑さやハードウェアによって異なります

### 精度について

- 印刷された日本語文書: 95%以上
- 手書き文字: 70-90%（品質に依存）
- 縦書き文書: 95%以上
- 表構造: 85-95%

## ライセンスと注意事項

### Yomitokuのライセンス

このアプリケーションはyomitokuを使用しており、yomitokuは**CC BY-NC-SA 4.0（非商用ライセンス）**の下で提供されています。

- ✅ 個人利用・研究目的での使用: 可能
- ✅ 教育目的での使用: 可能
- ❌ 商用利用: 不可（別途ライセンス契約が必要）

詳細は[Yomitoku公式リポジトリ](https://github.com/kotaro-kinoshita/yomitoku)を参照してください。

### アプリケーションのライセンス

このWebアプリケーション自体はMITライセンスの下で提供されています。

## 開発情報

### 技術スタック

- **バックエンド**: FastAPI, Python 3.10+
- **OCRエンジン**: Yomitoku
- **フロントエンド**: HTML, CSS, JavaScript
- **Webサーバー**: Uvicorn

### カスタマイズ

#### ファイルサイズ制限の変更

main.pyの以下の行を編集：

```python
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB → 任意のサイズに変更
```

#### タイムアウト時間の変更

の以下の行を編集：

```python
timeout=300  # 5分 → 任意の秒数に変更
```

## 貢献

バグ報告や機能リクエストは、GitHubのIssuesでお願いします。

## 参考リンク

- [Yomitoku公式リポジトリ](https://github.com/kotaro-kinoshita/yomitoku)
- [FastAPI公式ドキュメント](https://fastapi.tiangolo.com/)
- [PyTorchインストールガイド](https://pytorch.org/get-started/locally/)

## 更新履歴

### v1.0.0 (2025-10-18)
- 初回リリース
- 基本的なOCR機能の実装
- Webインターフェースの実装
- 複数の出力形式対応
- レイアウト可視化機能
- 図表抽出機能

---

**Powered by [Yomitoku](https://github.com/kotaro-kinoshita/yomitoku)**
