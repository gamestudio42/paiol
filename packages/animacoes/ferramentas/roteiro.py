# O que muda de uma cena para outra. CENA escolhe: folia (a primeira) ou tropeiro; no som e no video leve, tambem estudio, dedicatoria e paiol.
import os, math
CENA = os.environ.get('CENA', 'folia')
def ponto(x, y, z):
    """lugar no desenho (2560 x 1440) de um ponto da cena, em metros; a mesma camera de palco.ts"""
    a = math.atan2(.2, 14.2); d = 14.2 - z; h = y - 2.7; fundo = d * math.cos(a) - h * math.sin(a); alto = h * math.cos(a) + d * math.sin(a); f = 720 / math.tan(math.radians(12.8)); return 1280 + x / fundo * f, 720 - alto / fundo * f
# ORDEM: de tras para a frente. INICIO: em que desenho cada pano comeca a ser pregado. PRONTO: quando o fundo acabou.
# ACENDE: quando a casa acende. AVESSO: o que e costurado da direita para a esquerda. LACO: o trecho que repete.
# ROSTO_LISO: sem ponto corrido na pele do rosto, para quem aparece mais de perto.
CENAS = dict(
    folia=dict(ORDEM=['ceu', 'cauda', 'estrelinha', 'estrela', 'estrela.miolo', 'serra', 'morro', 'vizinha', 'mato', 'chao', 'rua', 'arvore', 'mangueira', 'casa'],
        INICIO={'ceu': 1, 'serra': 5.5, 'morro': 7, 'vizinha': 10, 'mato': 9, 'chao': 9.5, 'rua': 13, 'arvore': 12, 'mangueira': 12.5, 'casa': 13.5, 'cauda': 20.5, 'estrela': 19, 'estrelinha': 16, 'estrela.miolo': 20},
        ROSTO_LISO=False, PRONTO=27, ACENDE=53, AVESSO=(), SEM_HALO=(12, 13, 14), DESENHOS=116, LACO=(83, 115), CAPA=100, NOMES=('folia-chegando', 'folia-cantando-laco')),
    tropeiro=dict(ORDEM=['ceu', 'sol', 'sol.miolo', 'nuvem', 'serra', 'morro', 'vizinha', 'mato', 'chao', 'rua', 'casario', 'capela', 'cruzeiro', 'figueira', 'bica'],
        INICIO={'ceu': 1, 'sol': 6, 'sol.miolo': 7, 'nuvem': 7, 'serra': 5.5, 'morro': 7, 'vizinha': 10, 'mato': 9, 'chao': 9.5, 'rua': 17, 'casario': 11, 'capela': 13, 'cruzeiro': 15.5, 'figueira': 13.5, 'bica': 16.5},
        ROSTO_LISO=True, PRONTO=29, ACENDE=None, AVESSO=('rua',), SEM_HALO=(), DESENHOS=136, LACO=(101, 135), CAPA=112, NOMES=('tropeiro-chegando', 'tropeiro-no-largo-laco')),
    # as aberturas nao tem 3D: vinheta.py, dedicatoria.py e chegada.py desenham tudo, e daqui so sai a duracao
    estudio=dict(DESENHOS=80), dedicatoria=dict(DESENHOS=64), paiol=dict(DESENHOS=96),
)
R = CENAS[CENA]
