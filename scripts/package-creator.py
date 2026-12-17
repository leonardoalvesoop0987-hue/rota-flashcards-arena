"""Empacota o criador com o contrato e o validador da mesma revisão da PWA."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
skill = "skills/gerar-atividades-rota-arena/"
out = root / "artifacts" / "rota-arena-json-1.1.0.zip"
out.parent.mkdir(exist_ok=True)
with ZipFile(out, "w", ZIP_DEFLATED) as archive:
    archive.write(root / "creator/plugin.json", "plugin.json")
    archive.write(root / "creator" / skill / "SKILL.md", skill + "SKILL.md")
    archive.write(root / "scripts/validate-study.mjs", skill + "scripts/validate-study.mjs")
    for name in ("model.js", "activities-images.js", "activities.js"):
        archive.write(root / "src" / name, skill + "resources/src/" + name)
    for path in sorted((root / "schemas").glob("*.json")):
        archive.write(path, skill + "resources/schemas/" + path.name)
    for path in sorted((root / "test/fixtures/activities").glob("*.json")):
        archive.write(path, skill + "resources/examples/" + path.name)
    archive.write(root / "test/fixtures/deck-exemplo.json", skill + "resources/examples/deck-exemplo.json")
print(out)
