# Skyrim LE PatchForge — Como Compilar o .EXE no GitHub

Este pacote já contém o código completo da ferramenta, a configuração do Electron (`electron/main.cjs` e `electron-builder.json`) e o workflow automático do GitHub Actions (`.github/workflows/build-windows-exe.yml`).

## Passo a Passo para Gerar o `.exe` Gratuitamente no GitHub

1. **Crie um repositório no GitHub** (público ou privado).
2. **Envie todos os arquivos deste `.zip`** para a branch `main` do repositório (você pode descompactar o `.zip` e enviar via Git ou pela opção *uploading an existing file* no site do GitHub, lembrando de incluir a pasta oculta `.github`).
3. **Baixe o executável compilado**:
   - No GitHub, abra a aba **Actions**.
   - Clique no workflow **Build Windows EXE (Skyrim LE PatchForge)** (se não tiver iniciado automaticamente, clique em **Run workflow**).
   - Quando terminar (cerca de 2 a 3 minutos), role até **Artifacts** e baixe **`Skyrim-LE-PatchForge-Windows-EXE`**.
   - Dentro do arquivo baixado estará o **`Skyrim-LE-PatchForge-1.0.0-Portable.exe`**, pronto para executar no Windows sem precisar instalar nada.
