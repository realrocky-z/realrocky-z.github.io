"""Build the public SQL Forge portable archive from repository files."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / 'files/work/sqlf-workbench.zip'
SERVE = '''from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
print('SQL Forge: http://127.0.0.1:8773/work/quagent/', flush=True)
ThreadingHTTPServer(('127.0.0.1', 8773), partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).parent))).serve_forever()
'''
README = '''# SQL Forge portable workbench
Requires Python 3.11+ to serve files locally. No pip packages required.
Run: python serve.py
Open http://127.0.0.1:8773/work/quagent/
Read work/quagent/guide.html for import, export, recovery and limits.
Tests (Node.js required): node --test work/quagent/tests/forge.test.cjs work/quagent/tests/guard.test.mjs work/quagent/tests/compare.test.mjs work/quagent/tests/copy.test.mjs
Rebuild this archive: python scripts/build_sqlf_workbench.py
Data, runtime dependencies, source, tests and licenses are included.
'''
def main():
    entries = {}
    for folder in ['work/quagent', 'docs/sqlf']:
        for p in sorted((ROOT / folder).rglob('*')):
            if p.is_file() and '__pycache__' not in p.parts:
                entries[p.relative_to(ROOT).as_posix()] = p.read_bytes()
    for name in ['css/style.css', 'files/work/quagent-local.zip', 'files/work/quagent-onepage.pdf', 'scripts/build_sqlf_workbench.py']:
        entries[name] = (ROOT / name).read_bytes()
    entries['serve.py'] = SERVE.encode()
    entries['README.md'] = README.encode()
    entries['index.html'] = b'<meta http-equiv="refresh" content="0;url=work/quagent/">'
    name='work/quagent/index.html'
    entries[name]=entries[name].decode('utf-8-sig').replace('../../files/work/sqlf-workbench.zip','https://realrocky-z.github.io/files/work/sqlf-workbench.zip').encode()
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
