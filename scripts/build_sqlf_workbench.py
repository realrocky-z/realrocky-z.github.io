"""Build the public SQL Forge portable archive from repository files."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'files/work/sqlf-workbench.zip'
def main():
    entries = {}
    # The portable download contains the application, not internal review notes,
    # personal work materials, or the older standalone MCP bundle.
    for folder in ['work/quagent']:
        for p in sorted((ROOT / folder).rglob('*')):
            if p.is_file() and '__pycache__' not in p.parts:
                entries[p.relative_to(ROOT).as_posix()] = p.read_bytes()
    for name in ['css/style.css', 'serve.py', 'mcp_server.py']:
        entries[name] = (ROOT / name).read_bytes()
    entries['README.md'] = (ROOT / 'docs/sqlf/使用与复现.md').read_bytes()
    entries['index.html'] = b'<meta http-equiv="refresh" content="0;url=work/quagent/">'
    for page in ['index.html', 'guide.html', 'practice.html']:
        key = 'work/quagent/' + page
        html = entries[key].decode('utf-8-sig')
        html = html.replace('../../index.html#work', 'index.html')
        html = html.replace('../../files/work/', 'https://realrocky-z.github.io/files/work/')
        entries[key] = ('\n'.join(line for line in html.splitlines() if 'fonts.googleapis.com' not in line) + '\n').encode()
    DEST.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(DEST, 'w', ZIP_DEFLATED) as z:
        for name, data in sorted(entries.items()):
            info=ZipInfo(name, (2026,12,8,0,0,0));info.compress_type=ZIP_DEFLATED;info.external_attr=0o644 << 16
            z.writestr(info,data)
    with ZipFile(DEST) as z:
        assert z.testzip() is None
    print('Built', len(entries), 'files:', DEST.name)
if __name__ == '__main__':
    main()
