"""Empacota o criador com o contrato e o validador da mesma revisão da PWA."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json

root = Path(__file__).resolve().parents[1]
skill = "skills/gerar-atividades-rota-arena/"
version = json.loads((root / "creator/plugin.json").read_text(encoding="utf-8"))["version"]
out = root / "artifacts" / f"rota-arena-json-{version}.zip"
out.parent.mkdir(exist_ok=True)
with ZipFile(out, "w", ZIP_DEFLATED) as archive:
    archive.write(root / "creator/plugin.json", "plugin.json")
    archive.write(root / "creator" / skill / "SKILL.md", skill + "SKILL.md")
    archive.write(root / "scripts/validate-study.mjs", skill + "scripts/validate-study.mjs")
    archive.write(root / "scripts/convert-study-pdf.py", skill + "scripts/convert-study-pdf.py")
    for name in ("model.js", "activities-images.js", "activities.js"):
        archive.write(root / "src" / name, skill + "resources/src/" + name)
    for path in sorted((root / "schemas").glob("*.json")):
        archive.write(path, skill + "resources/schemas/" + path.name)
    for path in sorted((root / "test/fixtures/activities").glob("*.json")):
        archive.write(path, skill + "resources/examples/" + path.name)
    archive.write(root / "test/fixtures/deck-exemplo.json", skill + "resources/examples/deck-exemplo.json")
    archive.write(root / "test/fixtures/deck-cinco.flashcards.json", skill + "resources/examples/deck-cinco.flashcards.json")
    for path in sorted((root / "test/fixtures/conversion").glob("*")):
        if path.is_file():
            archive.write(path, skill + "resources/conversion/" + path.name)
print(out)
