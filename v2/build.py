from pathlib import Path
import argparse
import base64
import json
import zipfile

source = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=source.parent / 'downloads')
output = parser.parse_args().output
output.mkdir(parents=True, exist_ok=True)

seed = json.loads((source / 'seed.json').read_text(encoding='utf-8'))
assert len(seed) == 278
seed_js = 'const INITIAL_TERMS=' + json.dumps(seed, ensure_ascii=False).replace('<', '\\u003c') + ';'
html = (source / 'index.html').read_text(encoding='utf-8')
css = (source / 'style.css').read_text(encoding='utf-8')
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>' + css + '</style>')
svg = 'data:image/svg+xml;base64,' + base64.b64encode((source / 'shin.svg').read_bytes()).decode()
for name in ['seed.js', 'strategies.js', 'app.js', 'analysis.js', 'xlsx.js',
             'vendor/jszip.min.js', 'importer.js', 'learning.js']:
    js = seed_js if name == 'seed.js' else (source / name).read_text(encoding='utf-8')
    js = js.replace('src="shin.svg"', 'src="' + svg + '"')
    html = html.replace(f'<script src="{name}"></script>', '<script>' + js + '</script>')

license_file = source / 'vendor/JSZIP-LICENSE.md'
html = html.replace('</body>', '<script type="text/plain" id="third-party-licenses">' +
                    license_file.read_text(encoding='utf-8') + '</script></body>')
name = 'Research-Studio-GPT-Cheng'
readme = '''小新研究室 · GPT 与程译双译本工作台

1. 解压后，用 Chrome 普通窗口打开 Research-Studio-GPT-Cheng.html。可断网运行，无需安装。
2. 已在 V2 填写过数据时，请先在 V2 点“导出全部备份”。随后在新版点“导入备份”，选该 JSON 文件。导入会替换新版当前工作区。请先备份现有工作区，并保留旧文件和备份。
3. 新版沿用 278 项、五类词条、原序号、重复词条和 Aixélá 标注。历史 DeepSeek 章节、词条、指令和标注随全量 JSON 备份保留。
4. 章节页可保存中文原文、GPT 译文和程译。记录实际 GPT 模型、模式、指令、输入和首次输出；用“保存本章版本”留存快照。
5. 批量导入支持章节 TXT／DOCX、XLSX／CSV／TSV，以及外部 AI 会话返回的对齐 TSV。旧三译本表格可导入 GPT 和程译字段。需人工复核语义对应；工具不联网生成译文。
6. 词条编辑保留组合策略、主策略、标注依据和效果分析，并提供双译本文化重构比较字段。
7. “GPT 翻译倾向”显示总体与五类的策略频数、占比和双边配对差异。统计单位为每译本每词条一项，按有效主策略计数；纳入已标注、有依据且非待复核的记录。内置词表无译文和标注，导入并标注后才有统计结论。
8. 双译本 Excel 含五类表、章节关联、Aixélá 策略标注、对齐核对、文化重构比较、策略分布和配对差异。完整迁移和长期存档请使用 JSON 备份。
'''
page = output / f'{name}.html'
page.write_text(html, encoding='utf-8')
with zipfile.ZipFile(output / f'{name}.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    archive.write(page, f'{name}/{page.name}')
    archive.writestr(f'{name}/README.txt', readme)
    archive.write(license_file, f'{name}/JSZIP-LICENSE.txt')
print('Built', page, 'with 278 terms and 24 chapters')
