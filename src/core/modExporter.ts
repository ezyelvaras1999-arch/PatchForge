import {strToU8, zipSync} from 'fflate';
import {SOURCE_FILES} from 'virtual:source-bundle';
import type {ModManagerTarget} from '../types/skyrim';

export function buildSourceRepoZip(): {bytes: Uint8Array; fileCount: number} {
  const entries: Record<string, Uint8Array> = {};
  const keys = Object.keys(SOURCE_FILES);
  for (const relPath of keys) {
    entries[relPath] = strToU8(SOURCE_FILES[relPath]);
  }
  return {
    bytes: zipSync(entries, {level: 6}),
    fileCount: keys.length,
  };
}

export interface GeneratedIniFile {
  path: string; // e.g. "Data/PatchForge_DISTR.ini" or "Data/SKSE/Plugins/SkyPatcher/weapon/Armas.ini"
  framework: 'SPID' | 'KID' | 'OnlyPatch';
  content: string;
  ruleCount: number;
}

export interface ExportPackageOptions {
  packName: string;
  packVersion: string;
  packAuthor: string;
  modManager: ModManagerTarget;
  files: GeneratedIniFile[];
  includeMetaIni: boolean;
}

function buildMo2MetaIni(opts: ExportPackageOptions): string {
  return [
    '[General]',
    `modid=0`,
    `version=${opts.packVersion || '1.0.0'}`,
    `newestVersion=${opts.packVersion || '1.0.0'}`,
    `category="24,"`,
    `nexusFileStatus=1`,
    `installationFile=${opts.packName}.zip`,
    `repository=`,
    `ignoredVersion=`,
    `comments=Gerado com Skyrim LE PatchForge (${opts.files.length} arquivos de patch)`,
    `notes=Autor: ${opts.packAuthor || 'PatchForge'}`,
    `nexusDescription=Pacote automatizado SPID / KID / OnlyPatch para Skyrim Legendary Edition.`,
    `url=`,
    `hasCustomURL=false`,
    `lastNexusQuery=`,
    `lastNexusUpdate=`,
    `nexusLastModified=`,
    `converted=false`,
    `validated=false`,
    `color=@Variant(\\0\\0\\0\\x43\\0\\xff\\xff\\0\\0\\0\\0\\0\\0\\0\\0)`,
    `tracked=0`,
    '',
    '[installedFiles]',
    'size=0',
    '',
  ].join('\r\n');
}

function stripDataPrefix(filePath: string): string {
  return filePath.replace(/^Data[\\/]/i, '');
}

export function buildPackageZip(opts: ExportPackageOptions): Uint8Array {
  const zipEntries: Record<string, Uint8Array> = {};

  for (const file of opts.files) {
    // Root of archive corresponds to Skyrim Data/ (native for both MO2 archive install & Vortex)
    const relativeToData = stripDataPrefix(file.path).replace(/\\/g, '/');
    zipEntries[relativeToData] = strToU8(file.content.replace(/\n/g, '\r\n'));
  }

  if (opts.modManager === 'MO2' && opts.includeMetaIni) {
    zipEntries['meta.ini'] = strToU8(buildMo2MetaIni(opts));
  }

  const readme = [
    `Skyrim LE PatchForge - ${opts.packName} v${opts.packVersion}`,
    `Autor: ${opts.packAuthor || 'Usuário'}`,
    `Gerenciador alvo: ${opts.modManager}`,
    '',
    'COMO INSTALAR:',
    opts.modManager === 'MO2'
      ? '1. No Mod Organizer 2, clique em "Install a new mod from an archive" e selecione este .zip.\n2. Ative o mod na coluna esquerda com prioridade abaixo dos mods que ele referencia.\n3. Certifique-se de ter SPID (LE), KID (LE) e OnlyPatch ativos.'
      : '1. No Vortex, arraste este .zip para a área "Drop File(s)" na aba Mods.\n2. Instale e clique em Enable + Deploy Mods.\n3. Certifique-se de ter SPID (LE), KID (LE) e OnlyPatch instalados.',
    '',
    'ARQUIVOS INCLUÍDOS:',
    ...opts.files.map((f) => `- ${f.path} (${f.framework}, ${f.ruleCount} regras)`),
    '',
  ].join('\r\n');

  zipEntries['LEIA-ME_PATCHFORGE.txt'] = strToU8(readme);

  return zipSync(zipEntries, {level: 6});
}

export function buildPowerShellInstaller(opts: ExportPackageOptions): string {
  const safeName = opts.packName.replace(/[^a-zA-Z0-9_\- ]/g, '_').trim() || 'PatchForge_LE';
  const fileBlocks = opts.files
    .map((f) => {
      const rel = stripDataPrefix(f.path).replace(/\//g, '\\');
      const escapedContent = f.content.replace(/'/g, "''");
      return [
        `$targetFile = Join-Path $destRoot '${rel}'`,
        `$parentDir = Split-Path $targetFile -Parent`,
        `if (!(Test-Path $parentDir)) { New-Item -ItemType Directory -Path $parentDir -Force | Out-Null }`,
        `Set-Content -Path $targetFile -Value @'\n${escapedContent.replace(/'@/g, "' @")}\n'@ -Encoding UTF8`,
      ].join('\r\n');
    })
    .join('\r\n\r\n');

  const metaBlock =
    opts.modManager === 'MO2' && opts.includeMetaIni
      ? `\r\nSet-Content -Path (Join-Path $destRoot 'meta.ini') -Value @'\n${buildMo2MetaIni(opts)}\n'@ -Encoding UTF8`
      : '';

  return [
    '# Instalador automatico gerado pelo Skyrim LE PatchForge',
    'param(',
    '  [string]$TargetFolder = ""',
    ')',
    '',
    'if (-not $TargetFolder) {',
    '  Write-Host "Informe o caminho da pasta MO2\\mods ou Skyrim\\Data:" -ForegroundColor Yellow',
    '  $TargetFolder = Read-Host "Caminho completo"',
    '}',
    '',
    'if (!(Test-Path $TargetFolder)) {',
    '  Write-Error "Pasta nao encontrada: $TargetFolder"',
    '  exit 1',
    '}',
    '',
    `$modName = '${safeName}'`,
    '$isMo2Mods = (Split-Path $TargetFolder -Leaf) -ieq "mods"',
    '$destRoot = if ($isMo2Mods) { Join-Path $TargetFolder $modName } else { $TargetFolder }',
    'if (!(Test-Path $destRoot)) { New-Item -ItemType Directory -Path $destRoot -Force | Out-Null }',
    '',
    fileBlocks,
    metaBlock,
    '',
    'Write-Host "Patch aplicado com sucesso em: $destRoot" -ForegroundColor Green',
    '',
  ].join('\r\n');
}

export async function writePackageToDirectoryHandle(
  rootHandle: FileSystemDirectoryHandle,
  opts: ExportPackageOptions,
): Promise<{writtenPaths: string[]; baseLabel: string}> {
  const safeName = opts.packName.replace(/[<>:"/\\|?*]/g, '_').trim() || 'PatchForge_LE';
  const rootLower = rootHandle.name.toLowerCase();

  let targetRoot = rootHandle;
  let baseLabel = rootHandle.name;

  // If user selected MO2 root (contains "mods"), or directly selected "mods", create mod subfolder
  if (rootLower === 'mods') {
    targetRoot = await rootHandle.getDirectoryHandle(safeName, {create: true});
    baseLabel = `${rootHandle.name}/${safeName}`;
  } else if (rootLower !== 'data') {
    try {
      const modsSub = await rootHandle.getDirectoryHandle('mods', {create: false});
      targetRoot = await modsSub.getDirectoryHandle(safeName, {create: true});
      baseLabel = `${rootHandle.name}/mods/${safeName}`;
    } catch {
      // Otherwise treat selected folder as mod/data destination
      targetRoot = rootHandle;
    }
  }

  const writtenPaths: string[] = [];

  for (const file of opts.files) {
    const rel = stripDataPrefix(file.path).replace(/\\/g, '/');
    const parts = rel.split('/').filter(Boolean);
    let currentDir = targetRoot;

    for (let i = 0; i < parts.length - 1; i++) {
      currentDir = await currentDir.getDirectoryHandle(parts[i], {create: true});
    }

    const fileName = parts[parts.length - 1];
    const fileHandle = await currentDir.getFileHandle(fileName, {create: true});
    const writable = await fileHandle.createWritable();
    await writable.write(file.content.replace(/\n/g, '\r\n'));
    await writable.close();
    writtenPaths.push(`${baseLabel}/${rel}`);
  }

  if (opts.modManager === 'MO2' && opts.includeMetaIni && rootLower !== 'data') {
    const metaHandle = await targetRoot.getFileHandle('meta.ini', {create: true});
    const writable = await metaHandle.createWritable();
    await writable.write(buildMo2MetaIni(opts));
    await writable.close();
    writtenPaths.push(`${baseLabel}/meta.ini`);
  }

  return {writtenPaths, baseLabel};
}

export function triggerBlobDownload(data: Uint8Array | string, filename: string, mime: string): void {
  const bytes = typeof data === 'string' ? strToU8(data) : data;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {type: mime});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
