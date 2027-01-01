"""Build the chapter and install the two verified runtime assets locally."""
from pathlib import Path
from hashlib import sha256
import shutil
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
archive = Path(sys.argv[1])
digest = '88196450786ee68f0ecb1ad327c92299398af4240e8058d7116c97584218b6b3'
if sha256(archive.read_bytes()).hexdigest() != digest:
    sys.exit('Expected the original gr4-studio-web ZIP from run 52891332551')
subprocess.run(['jupyter-book', 'build', '--html'], cwd=root / 'book', check=True)
target = root / 'book/_build/html/lab'
shutil.copytree(root / 'lab', target, dirs_exist_ok=True)
shutil.copyfile(root / 'flowgraphs/fir.yaml', target / 'fir.yaml')
with zipfile.ZipFile(archive) as bundle:
    for name in ['wasm/gr4cp_wasm.mjs', 'wasm/gr4cp_wasm.wasm']:
        bundle.extract(name, target)
print('Run python3 scripts/serve.py and open http://127.0.0.1:8765/')
