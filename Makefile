# ============================================================
# 🚀 CodeCortex VSCode Extension - Garantili Yayın Makefile
# ============================================================

# ----------------- DEĞİŞKENLER -----------------
PUBLISHER ?= masterpiecespace
BRANCH ?= main
MSG ?= "WIP: Geliştirme çalışmaları"
VSCE_BIN := $(shell which vsce)

# ----------------- YARDIMCI FONKSİYONLAR -----------------
check-env:
	@echo "🧩 Ortam doğrulanıyor..."
	@if ! command -v pnpm >/dev/null 2>&1; then \
	  echo "❌ pnpm yüklü değil. Lütfen 'npm install -g pnpm' komutunu çalıştır."; exit 1; \
	fi
	@if ! command -v node >/dev/null 2>&1; then \
	  echo "❌ Node.js yüklü değil."; exit 1; \
	fi
	@if [ -z "$$VSCE_PAT" ]; then \
	  echo "⚠️  Uyarı: VSCE_PAT ortam değişkeni tanımlı değil."; \
	  echo "   Marketplace yayını başarısız olabilir. Tanımlamak için:"; \
	  echo "   export VSCE_PAT=YOUR_TOKEN"; \
	fi
	@echo "✅ Ortam kontrolü tamamlandı."

check-deps:
	@echo "🔍 Bağımlılıklar kontrol ediliyor..."
	@MISSING=$$(pnpm list --depth 1 2>&1 | grep -E "missing" || true); \
	if [ ! -z "$$MISSING" ]; then \
	  echo "⚠️  Eksik bağımlılıklar bulundu:"; \
	  echo "$$MISSING"; \
	  echo "📦 Gerekli bağımlılıklar yükleniyor..."; \
	  pnpm add -D @babel/core@^7.23.9 @babel/preset-env@^7.23.9 @commitlint/cli@^17.8.1; \
	fi
	@echo "✅ Bağımlılıklar eksiksiz."

# ----------------- TEMİZLEME VE SIFIRLAMA -----------------
clean:
	@echo "🧹 Proje temizleniyor: node_modules, lock dosyaları ve önbellek..."
	rm -rf node_modules pnpm-lock.yaml
	pnpm store prune
	@echo "✅ Temizleme tamamlandı."

reinstall: clean
  pnpm install
	@echo "✅ Yeniden kurulum tamamlandı."

# ----------------- DERLEME -----------------
build: check-env check-deps
	@echo "🏗️  Derleme başlatılıyor..."
	pnpm run webpack
	pnpm run compile
	@echo "🔨 TensorFlow Native Modülleri yeniden derleniyor..."
	@echo "✅ Derleme tamamlandı."

# ----------------- VSCE LOGIN -----------------
login:
	@echo "➡️  '$(PUBLISHER)' yayıncısı için Marketplace'e giriş yapılıyor..."
	@echo "Lütfen Personal Access Token'ınızı (PAT) yapıştırın."
	node $(VSCE_BIN) login $(PUBLISHER)

# ----------------- YAYIN KOMUTLARI -----------------
# vsce, which vsce komutundan aldığı path'i kullanır.
publish: build
	@echo "🚀 Eklentinin mevcut sürümü Marketplace'e yayınlanıyor..."
	pnpm run publish

publish-patch: build
	@echo "🚀 Eklenti küçük bir düzeltme (patch) ile güncellenip yayınlanıyor..."
	pnpm run publish patch

publish-minor: build
	@echo "🚀 Eklenti yeni bir özellik (minor) ile güncellenip yayınlanıyor..."
	pnpm run publish minor

publish-major: build
	@echo "🚀 Eklenti büyük bir değişiklik (major) ile güncellenip yayınlanıyor..."
	pnpm run publish major

# ----------------- VSIX OLUŞTURMA -----------------
package: build
	@echo "📦 VSIX paketi oluşturuluyor..."
	pnpm run package 
	@echo "✅ Paket hazır: CodeCortex-*.vsix"

# ----------------- GIT AKIŞI -----------------
integrate:
	@echo "Hedef branch: $(BRANCH)"
	@echo "Commit mesajı: $(MSG)"
	@echo "--------------------------------------------------"
	@git checkout $(BRANCH)
	@git pull
	@echo "\n🔄 'gemini_temp' branch'ine geri dönülüyor..."
	@git checkout gemini_temp
	@MERGE_BASE=$$(git merge-base $(BRANCH) HEAD); \
	echo "\n⚙️  Ortak ata commit: $$MERGE_BASE"; \
	git reset --soft $$MERGE_BASE; \
	git commit -m "$(MSG)"
	@echo "\n✅ Branch temizlendi, merge'e hazır."

# ----------------- TOPLU KOMUT -----------------
verify-and-publish-minor: clean setup check-deps build publish-minor
	@echo "🎯 Her şey başarıyla tamamlandı. Eklenti Marketplace'e yüklendi."

.PHONY: setup init clean reinstall build debug run login publish publish-patch publish-minor publish-major package integrate verify-and-publish-minor