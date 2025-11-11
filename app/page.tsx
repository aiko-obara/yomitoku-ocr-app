import { ThemeSwitcher } from "@/components/theme-switcher";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center bg-gradient-to-b from-background to-muted">
      <div className="flex-1 w-full flex flex-col items-center">
        <nav className="w-full flex justify-center border-b border-b-foreground/10 h-16 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="w-full max-w-5xl flex justify-between items-center p-3 px-5 text-sm">
            <div className="flex gap-5 items-center font-semibold">
              <Link href={"/"}>Yomitoku OCR</Link>
            </div>
            <div className="flex gap-4 items-center">
              <ThemeSwitcher />
            </div>
          </div>
        </nav>

        <div className="flex-1 flex flex-col gap-12 max-w-4xl p-8 justify-center items-center w-full">
          <div className="flex flex-col gap-6 items-center text-center">
            <h1 className="text-5xl lg:text-6xl font-bold tracking-tight">
              Yomitoku OCR
            </h1>
            <p className="text-xl lg:text-2xl text-muted-foreground max-w-2xl">
              日本語文書を高精度でテキスト化するOCRアプリケーション
            </p>
          </div>

          <div className="w-full max-w-md p-8 bg-card rounded-lg border shadow-lg">
            <h2 className="text-2xl font-bold mb-4">使い方</h2>
            <ol className="list-decimal list-inside space-y-3 text-muted-foreground mb-6">
              <li>ターミナルで以下のコマンドを実行</li>
              <div className="bg-muted p-3 rounded-md font-mono text-sm my-2">
                cd yomitoku-app<br />
                source ../venv/bin/activate<br />
                python main.py
              </div>
              <li>ブラウザで以下のURLにアクセス</li>
              <div className="bg-muted p-3 rounded-md font-mono text-sm my-2">
                http://localhost:8000
              </div>
              <li>画像をアップロードしてOCR処理を開始</li>
            </ol>

            <a
              href="http://localhost:8000"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-full rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 bg-primary text-primary-foreground hover:bg-primary/90 h-11 px-8"
            >
              Yomitoku OCRを開く →
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl mt-8">
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="font-semibold mb-2">📤 簡単アップロード</h3>
              <p className="text-sm text-muted-foreground">
                ドラッグ&ドロップで画像をアップロード
              </p>
            </div>
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="font-semibold mb-2">🔍 高精度OCR</h3>
              <p className="text-sm text-muted-foreground">
                日本語文書を高精度でテキスト化
              </p>
            </div>
            <div className="p-6 bg-card rounded-lg border">
              <h3 className="font-semibold mb-2">📊 複数出力形式</h3>
              <p className="text-sm text-muted-foreground">
                Markdown、テキスト、HTML、JSON対応
              </p>
            </div>
          </div>

          <div className="w-full max-w-3xl p-6 bg-muted/50 rounded-lg border">
            <h3 className="font-semibold mb-3">📋 対応フォーマット</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">画像:</span> JPG, PNG
              </div>
              <div>
                <span className="font-medium">文書:</span> PDF
              </div>
              <div>
                <span className="font-medium">最大サイズ:</span> 10MB
              </div>
              <div>
                <span className="font-medium">処理時間:</span> 数秒〜数分
              </div>
            </div>
          </div>
        </div>

        <footer className="w-full flex items-center justify-center border-t mx-auto text-center text-xs gap-8 py-8 mt-12">
          <p className="text-muted-foreground">
            Powered by{" "}
            <a
              href="https://github.com/kotaro-kinoshita/yomitoku"
              target="_blank"
              className="font-bold hover:underline"
              rel="noreferrer"
            >
              Yomitoku
            </a>
          </p>
        </footer>
      </div>
    </main>
  );
}
