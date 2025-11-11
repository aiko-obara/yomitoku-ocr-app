// Yomitoku OCRアプリケーション - フロントエンドJavaScript
// Cosmic UI Edition

// グローバル変数
let currentFileId = null;
let currentResults = null;
let currentImageData = null;

// DOM要素の取得
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const previewArea = document.getElementById('previewArea');
const previewImage = document.getElementById('previewImage');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const clearBtn = document.getElementById('clearBtn');
const optionsSection = document.getElementById('optionsSection');
const processBtn = document.getElementById('processBtn');
const processBtnText = document.getElementById('processBtnText');
const loading = document.getElementById('loading');
const resultsSection = document.getElementById('resultsSection');
const newProcessBtn = document.getElementById('newProcessBtn');

// イベントリスナーの設定
document.addEventListener('DOMContentLoaded', () => {
    initializeEventListeners();
    initializeOverlayControls();
});

function initializeEventListeners() {
    // ファイル選択
    fileInput.addEventListener('change', handleFileSelect);

    // ドラッグ&ドロップ
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);

    // クリアボタン
    clearBtn.addEventListener('click', clearUpload);

    // OCR処理ボタン
    processBtn.addEventListener('click', processOCR);

    // 新しい処理ボタン
    newProcessBtn.addEventListener('click', resetApp);

    // タブ切り替え
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            switchTab(e.target.dataset.tab);
        });
    });
}

// ドラッグオーバー処理
function handleDragOver(e) {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
}

// ドラッグリーブ処理
function handleDragLeave(e) {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
}

// ドロップ処理
function handleDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
}

// ファイル選択処理
function handleFileSelect(e) {
    const files = e.target.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
}

// ファイル処理
async function handleFile(file) {
    // ファイル検証
    const allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
        alert('サポートされていないファイル形式です。\n対応形式: JPG, PNG, PDF');
        return;
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
        alert('ファイルサイズが大きすぎます。\n最大サイズ: 10MB');
        return;
    }

    // プレビュー表示
    if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImage.src = e.target.result;
        };
        reader.readAsDataURL(file);
    } else {
        previewImage.src = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIj48dGV4dCB4PSI1MCUiIHk9IjUwJSIgZm9udC1zaXplPSI0MCIgdGV4dC1hbmNob3I9Im1pZGRsZSI+8J+ThDwvdGV4dD48L3N2Zz4=';
    }

    fileName.textContent = `ファイル名: ${file.name}`;
    fileSize.textContent = `サイズ: ${formatFileSize(file.size)}`;

    // UIの更新
    uploadArea.style.display = 'none';
    previewArea.style.display = 'block';
    optionsSection.style.display = 'block';
    resultsSection.style.display = 'none';

    // ファイルのアップロード
    await uploadFile(file);
}

// ファイルアップロード
async function uploadFile(file) {
    try {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            currentFileId = result.file_id;
            console.log('ファイルアップロード成功:', result);
        } else {
            throw new Error(result.detail || 'アップロードに失敗しました');
        }
    } catch (error) {
        console.error('アップロードエラー:', error);
        alert(`アップロードエラー: ${error.message}`);
        clearUpload();
    }
}

// OCR処理
async function processOCR() {
    if (!currentFileId) {
        alert('ファイルをアップロードしてください');
        return;
    }

    // オプションの取得
    const useLite = document.getElementById('useLite').checked;
    const visualize = document.getElementById('visualize').checked;
    const extractFigures = document.getElementById('extractFigures').checked;
    const outputFormat = document.getElementById('outputFormat').value;

    // UIの更新
    optionsSection.style.display = 'none';
    loading.style.display = 'block';
    processBtn.disabled = true;
    processBtnText.textContent = '処理中...';

    try {
        const formData = new FormData();
        formData.append('file_id', currentFileId);
        formData.append('output_format', outputFormat);
        formData.append('use_lite', useLite);
        formData.append('visualize', visualize);
        formData.append('extract_figures', extractFigures);

        const response = await fetch('/api/ocr', {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (response.ok) {
            currentResults = result.results;
            displayResults(result.results);
        } else {
            throw new Error(result.detail || 'OCR処理に失敗しました');
        }
    } catch (error) {
        console.error('OCR処理エラー:', error);
        alert(`OCR処理エラー: ${error.message}`);
        optionsSection.style.display = 'block';
    } finally {
        loading.style.display = 'none';
        processBtn.disabled = false;
        processBtnText.textContent = '🚀 OCR処理を開始';
    }
}

// 結果表示
function displayResults(results) {
    // Markdown
    if (results.markdown) {
        document.getElementById('markdownResult').textContent = results.markdown;
    }

    // Text
    if (results.text) {
        document.getElementById('textResult').textContent = results.text;
    }

    // HTML
    if (results.html) {
        document.getElementById('htmlResult').innerHTML = results.html;
    }

    // JSON
    if (results.json) {
        document.getElementById('jsonResult').textContent = JSON.stringify(results.json, null, 2);
    }

    // 可視化
    if (results.visualization) {
        document.getElementById('visImage').src = results.visualization;
        document.querySelector('[data-tab="visualization"]').style.display = 'block';
    } else {
        document.querySelector('[data-tab="visualization"]').style.display = 'none';
    }

    // 図表
    if (results.figures && results.figures.length > 0) {
        const figuresGrid = document.getElementById('figuresGrid');
        figuresGrid.innerHTML = '';

        results.figures.forEach(figure => {
            const figureItem = document.createElement('div');
            figureItem.className = 'figure-item';
            figureItem.innerHTML = `
                <img src="/api/download/${currentFileId}/${figure}" alt="${figure}">
                <p>${figure}</p>
            `;
            figuresGrid.appendChild(figureItem);
        });

        document.getElementById('figuresSection').style.display = 'block';
    }

    // オーバーレイ表示
    renderOverlay(results);

    // 結果セクションを表示
    resultsSection.style.display = 'block';

    // 最初のタブにスクロール
    resultsSection.scrollIntoView({ behavior: 'smooth' });
}

// タブ切り替え
function switchTab(tabName) {
    // タブボタンの更新
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // タブペインの更新
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
}

// 結果ダウンロード
function downloadResult(format) {
    if (!currentResults || !currentResults[format]) {
        alert('ダウンロードする結果がありません');
        return;
    }

    let content = currentResults[format];
    let mimeType = 'text/plain';
    let extension = 'txt';

    if (format === 'markdown') {
        mimeType = 'text/markdown';
        extension = 'md';
        content = currentResults.markdown;
    } else if (format === 'html') {
        mimeType = 'text/html';
        extension = 'html';
        content = currentResults.html;
    } else if (format === 'json') {
        mimeType = 'application/json';
        extension = 'json';
        content = JSON.stringify(currentResults.json, null, 2);
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yomitoku_result_${currentFileId}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// 可視化画像ダウンロード
function downloadVisualization() {
    if (!currentResults || !currentResults.visualization) {
        alert('ダウンロードする可視化画像がありません');
        return;
    }

    const link = document.createElement('a');
    link.href = currentResults.visualization;
    link.download = `yomitoku_visualization_${currentFileId}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// アップロードクリア
function clearUpload() {
    fileInput.value = '';
    currentFileId = null;
    currentResults = null;

    uploadArea.style.display = 'block';
    previewArea.style.display = 'none';
    optionsSection.style.display = 'none';
    resultsSection.style.display = 'none';
}

// アプリリセット
function resetApp() {
    // クリーンアップAPI呼び出し（オプション）
    if (currentFileId) {
        fetch(`/api/cleanup/${currentFileId}`, {
            method: 'DELETE'
        }).catch(err => console.log('クリーンアップエラー:', err));
    }

    clearUpload();

    // ページトップへスクロール
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ファイルサイズのフォーマット
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// エラーハンドリング
window.addEventListener('error', (event) => {
    console.error('グローバルエラー:', event.error);
});

window.addEventListener('unhandledrejection', (event) => {
    console.error('未処理のPromise拒否:', event.reason);
});

// ========== オーバーレイ機能 ==========

// オーバーレイコントロールの初期化
function initializeOverlayControls() {
    const showOriginalImage = document.getElementById('showOriginalImage');
    const textOpacity = document.getElementById('textOpacity');

    if (showOriginalImage) {
        showOriginalImage.addEventListener('change', () => {
            if (currentResults) renderOverlay(currentResults);
        });
    }

    if (textOpacity) {
        textOpacity.addEventListener('input', () => {
            if (currentResults) renderOverlay(currentResults);
        });
    }
}

// オーバーレイレンダリング
function renderOverlay(results) {
    const canvas = document.getElementById('overlayCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const showOriginal = document.getElementById('showOriginalImage')?.checked ?? true;
    const opacity = (document.getElementById('textOpacity')?.value ?? 100) / 100;

    // 画像の読み込み
    const img = new Image();
    img.crossOrigin = 'anonymous';

    // プレビュー画像のソースを使用
    const previewImg = document.getElementById('previewImage');
    if (!previewImg || !previewImg.src) {
        console.error('プレビュー画像が見つかりません');
        return;
    }

    img.onload = function() {
        // キャンバスサイズを画像に合わせる
        canvas.width = img.width;
        canvas.height = img.height;

        // 元画像を描画
        if (showOriginal) {
            ctx.drawImage(img, 0, 0);
        } else {
            ctx.fillStyle = '#0a0e27';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // OCR結果のテキストを描画
        drawOCRText(ctx, results, opacity);
    };

    img.onerror = function() {
        console.error('画像の読み込みに失敗しました');
    };

    img.src = previewImg.src;
}

// OCRテキストの描画
function drawOCRText(ctx, results, opacity) {
    if (!results.json || !results.json.text) {
        console.warn('OCR結果にテキストデータがありません');
        return;
    }

    // words配列を取得（文字列からパース）
    let words = [];
    try {
        // results.json.textから正規表現でwords配列を抽出
        const textData = results.json.text;

        // WordPredictionオブジェクトを抽出
        const wordMatches = textData.matchAll(/WordPrediction\(points=\[\[([\d, \]]+)\], content='([^']+)'/g);

        for (const match of wordMatches) {
            const pointsStr = match[1];
            const content = match[2];

            // 座標をパース
            const coords = pointsStr.split('], [').map(pair => {
                const [x, y] = pair.replace(/[\[\]]/g, '').split(', ').map(Number);
                return [x, y];
            });

            words.push({
                points: coords,
                content: content
            });
        }
    } catch (error) {
        console.error('OCRデータのパースエラー:', error);
        return;
    }

    if (words.length === 0) {
        console.warn('認識されたテキストがありません');
        return;
    }

    // 各単語を描画
    words.forEach(word => {
        if (!word.points || word.points.length < 4) return;

        const points = word.points;
        const text = word.content;

        // バウンディングボックスを計算
        const minX = Math.min(...points.map(p => p[0]));
        const maxX = Math.max(...points.map(p => p[0]));
        const minY = Math.min(...points.map(p => p[1]));
        const maxY = Math.max(...points.map(p => p[1]));

        const width = maxX - minX;
        const height = maxY - minY;

        // 背景を描画（半透明）
        ctx.fillStyle = `rgba(20, 160, 230, ${0.2 * opacity})`;
        ctx.fillRect(minX, minY, width, height);

        // 枠線を描画
        ctx.strokeStyle = `rgba(20, 160, 230, ${opacity})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(minX, minY, width, height);

        // テキストを描画
        const fontSize = Math.max(12, height * 0.7);
        ctx.font = `${fontSize}px "Noto Sans JP", "Hiragino Sans", sans-serif`;
        ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
        ctx.textBaseline = 'top';

        // テキストシャドウ for better visibility
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 1;
        ctx.shadowOffsetY = 1;

        ctx.fillText(text, minX + 2, minY + 2);

        // シャドウをリセット
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
    });
}
