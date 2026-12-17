"""Converte PDFs de questões numeradas. Exige metadados de escopo e figuras revisados.

Dependências opcionais: PyMuPDF e rapidocr_onnxruntime para páginas sem texto.
O relatório separado registra o método e a confiança do OCR.
"""
import argparse
import base64
import json
import re
from pathlib import Path

import fitz


def convert(pdf_path, spec):
    pages, issues, assets, stimuli = [], [], [], []
    ocr = None
    with fitz.open(pdf_path) as pdf:
        for index, page in enumerate(pdf):
            native = page.get_text().strip()
            if native:
                pages.append({'page': index + 1, 'method': 'text', 'text': native, 'confidence': None})
            else:
                if ocr is None:
                    from rapidocr_onnxruntime import RapidOCR
                    ocr = RapidOCR()
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
                result, _ = ocr(pix.tobytes('png'))
                lines = sorted(result or [], key=lambda r: (round(r[0][0][1] / 12), r[0][0][0]))
                pages.append({'page': index + 1, 'method': 'ocr', 'text': '\n'.join(r[1] for r in lines),
                              'confidence': min((float(r[2]) for r in lines), default=0)})
            for fig in [f for f in spec.get('figures', []) if f['page'] == index + 1]:
                pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(fig['rect']), alpha=False)
                assets.append({'id': fig['id'], 'mimeType': 'image/png', 'alt': fig['alt'],
                               'dataBase64': base64.b64encode(pix.tobytes('png')).decode('ascii')})
                stimuli.append({'id': fig['id'], 'kind': 'figure', 'assetRefs': [fig['id']]})

    answers, questions, reading_key = {}, [], False
    for page in pages:
        for line in page['text'].splitlines():
            line = line.strip()
            if line.upper().startswith('GABARITO'):
                reading_key = True
                continue
            if reading_key:
                match = re.fullmatch(r'(\d+)\s*[:.\-]\s*([A-E])', line)
                if match:
                    answers[match[1]] = match[2]
                continue
            match = re.match(r'^(\d+)[.)]\s*(.+)', line)
            if match:
                number, prompt = match.groups()
                meta = spec['questions'].get(number)
                if not meta:
                    issues.append({'code': 'metadata', 'message': f'Questão {number} sem classificação confirmada.'})
                    continue
                questions.append({'id': 'q' + number, 'originalNumber': number, 'prompt': prompt,
                                  'disciplineId': meta['disciplineId'], 'topicIds': meta['topicIds'],
                                  'type': 'multiple_choice', 'options': [], 'answerKey': None,
                                  'source': f'{pdf_path.name}, página {page["page"]}',
                                  'stimulusIds': meta.get('stimulusIds', [])})
                continue
            match = re.match(r'^([A-E])[.)]\s*(.+)', line)
            if match and questions:
                questions[-1]['options'].append({'key': match[1], 'text': match[2]})
            elif line and questions and not questions[-1]['options']:
                questions[-1]['prompt'] += '\n' + line
    for q in questions:
        q['answerKey'] = answers.get(q['originalNumber'])
        if not q['answerKey']:
            issues.append({'code': 'answer-missing', 'message': f'Questão {q["originalNumber"]}: gabarito sem confirmação.'})
    for page in pages:
        if page['method'] == 'ocr' and page['confidence'] < 0.85 and page['page'] not in spec.get('verifiedOcrPages', []):
            issues.append({'code': 'ocr-review', 'message': f'Revise a página {page["page"]} extraída por OCR.'})
    doc = {'format': 'rota-arena.activity', 'schemaVersion': 1, 'activityId': spec['activityId'], 'revision': 1,
           'title': spec['title'], 'activityType': spec['activityType'], 'status': 'draft' if issues else 'ready',
           'scope': spec['scope'], 'source': {'kind': 'pdf', 'title': pdf_path.name},
           'disciplines': spec['disciplines'], 'questions': questions, 'assets': assets, 'stimuli': stimuli}
    if issues:
        doc['reviewIssues'] = issues
    return doc, {'source': pdf_path.name, 'pages': pages, 'issues': issues}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('pdf', type=Path)
    parser.add_argument('spec', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    document, report = convert(args.pdf, json.loads(args.spec.read_text(encoding='utf-8')))
    args.output.write_text(json.dumps(document, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    args.output.with_suffix('.report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
