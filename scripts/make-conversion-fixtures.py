"""Gera fontes autorais de teste para texto nativo, página escaneada e gabarito ausente."""
import json
import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

out = Path(__file__).resolve().parents[1] / 'test/fixtures/conversion'
out.mkdir(parents=True, exist_ok=True)
size = (600, 800)
font_path = Path(os.environ.get('ROTA_FIXTURE_FONT', 'C:/Windows/Fonts/arial.ttf'))
font = ImageFont.truetype(str(font_path) if font_path.exists() else 'DejaVuSans.ttf', 36)
scan = Image.new('RGB', (1200, 1600), 'white')
draw = ImageDraw.Draw(scan)
for i, line in enumerate(['2. Quantas unidades tem a barra A?', 'A. 2', 'B. 4', 'C. 6', 'D. 8']):
    draw.text((80, 90 + 85*i), line, fill='black', font=font)
draw.rectangle((80, 660, 1120, 1060), outline='black', width=3)
draw.rectangle((200, 740, 600, 815), fill='#3269a8')
draw.rectangle((200, 900, 800, 975), fill='#498254')
draw.text((120, 735), 'A', fill='black', font=font)
draw.text((120, 895), 'B', fill='black', font=font)

def native(pdf, lines):
    text = pdf.beginText(40, 750)
    text.setFont('Helvetica', 18)
    text.setLeading(30)
    for line in lines:
        text.textLine(line)
    pdf.drawText(text)

pdf = canvas.Canvas(str(out / 'com-gabarito.pdf'), pagesize=size, invariant=1)
native(pdf, ['1. Qual é o resultado de 2 + 3?', 'A. 3', 'B. 4', 'C. 5', 'D. 6'])
pdf.showPage()
pdf.drawImage(ImageReader(scan), 0, 0, width=600, height=800)
pdf.showPage()
native(pdf, ['GABARITO', '1: C', '2: B'])
pdf.save()
pdf = canvas.Canvas(str(out / 'sem-gabarito.pdf'), pagesize=size, invariant=1)
native(pdf, ['1. Qual é o resultado de 3 + 4?', 'A. 5', 'B. 6', 'C. 7', 'D. 8',
             '2. Qual palavra indica uma ação?', 'A. Correr', 'B. Mesa', 'C. Casa', 'D. Livro'])
pdf.save()

base = {'activityType': 'simulado', 'scope': {'coverage': 'all_disciplines'},
        'disciplines': [{'id': 'mat', 'name': 'Matemática', 'topics': [{'id': 'soma', 'name': 'Soma'}]},
                        {'id': 'port', 'name': 'Português', 'topics': [{'id': 'verbo', 'name': 'Verbos'}]}]}
for name, second in [('com-gabarito', {'disciplineId': 'mat', 'topicIds': ['soma'], 'stimulusIds': ['fig-2']}),
                     ('sem-gabarito', {'disciplineId': 'port', 'topicIds': ['verbo']})]:
    spec = {**base, 'activityId': name, 'title': 'Amostra ' + name,
            'questions': {'1': {'disciplineId': 'mat', 'topicIds': ['soma']}, '2': second}}
    if name == 'com-gabarito':
        spec['disciplines'] = [{'id': 'mat', 'name': 'Matemática', 'topics': [
            {'id': 'soma', 'name': 'Soma'}, {'id': 'grafico', 'name': 'Gráficos'}]}]
        spec['activityType'] = 'pratica_intercalada'
        spec['scope'] = {'coverage': 'single_discipline'}
        spec['questions']['2']['topicIds'] = ['grafico']
        spec['figures'] = [{'id': 'fig-2', 'page': 2, 'rect': [40, 330, 560, 530],
                            'alt': 'Gráfico de barras A e B, com 4 e 6 unidades.'}]
        # A página escaneada desta fonte autoral foi conferida com o desenho acima.
        spec['verifiedOcrPages'] = [2]
    (out / (name + '.spec.json')).write_text(json.dumps(spec, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
