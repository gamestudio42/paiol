# Fotografa o 3D: para cada desenho, o numero do pano, o lugar no pano e a luz.
import sys, os, shutil, json, threading, http.server, subprocess, numpy as np
from roteiro import R
from playwright.sync_api import sync_playwright
AQUI = os.path.abspath(os.path.dirname(__file__) + '/..'); FOTOS = os.environ.get('FOTOS', AQUI + '/quadros'); os.makedirs(FOTOS, exist_ok=True)
W, H = 2560, 1440; CENA = os.environ.get('CENA', 'folia'); JS = f'{FOTOS}/{CENA}.js'
if os.environ.get('CENARIO', '1') == '1': subprocess.run([shutil.which('npx'), '--yes', 'esbuild', f'cena3d/{CENA}.ts', '--bundle', '--format=esm', '--outfile=' + JS, '--log-level=error', '--alias:@paiol/sim=' + os.path.abspath(AQUI + '/../sim/src/index.ts'), '--alias:@paiol/ano=' + os.path.abspath(AQUI + '/../ano/src/index.ts'), '--alias:three=' + os.environ.get('THREE', os.path.abspath(AQUI + '/../../apps/game/node_modules/three'))], cwd=AQUI, check=True)
class S(http.server.BaseHTTPRequestHandler):
    def log_message(s, *a): pass
    def do_GET(s):
        js = s.path == '/cena.js'; c = open(JS, 'rb').read() if js else b'<!DOCTYPE html><meta charset=utf-8><script type=module src=/cena.js></script>'
        s.send_response(200); s.send_header('Content-Type', 'text/javascript' if js else 'text/html'); s.end_headers(); s.wfile.write(c)
    def do_POST(s):
        a = np.frombuffer(s.rfile.read(int(s.headers['Content-Length'])), np.float32).reshape(H, W, 4)[::-1]
        np.savez(FOTOS + s.path, n=np.rint(a[..., 0]).astype(np.uint16), u=np.rint(np.clip(a[..., 1], -120, 120) * 256).astype(np.int16), v=np.rint(np.clip(a[..., 2], -120, 120) * 256).astype(np.int16), l=np.rint(np.clip(a[..., 3], 0, 1) * 255).astype(np.uint8))
        s.send_response(200); s.end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), S); threading.Thread(target=srv.serve_forever, daemon=True).start()
lista = eval(sys.argv[1]) if len(sys.argv) > 1 else range(R['DESENHOS'])
cenario = os.environ.get('CENARIO', '1') == '1'
with sync_playwright() as p:
    # O navegador guarda memoria a cada foto: a cada 24 desenhos abre-se outro. As poses sao refeitas desde o comeco, sempre iguais.
    for bloco in [lista[i:i + 24] for i in range(0, len(lista), 24)] or [[]]:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME'), args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        g = b.new_page(); g.on('console', lambda m: print('pagina:', m.text) if m.type == 'error' else None); g.on('pageerror', lambda e: print('erro:', e))
        g.goto(f'http://127.0.0.1:{srv.server_port}/'); g.wait_for_function('window.pronto', timeout=60000)
        if cenario:
            cenario = False; json.dump(g.evaluate('RETALHOS'), open(FOTOS + '/retalhos.json', 'w')); camadas = g.evaluate('CAMADAS'); json.dump(camadas, open(FOTOS + '/camadas.json', 'w'))
            for c in camadas: g.evaluate(f"fotografa(0,'{c}','/c-{c}')")
        for k in bloco:
            r = g.evaluate(f"fotografa({k}/8,'tudo','/f{k:03d}')"); json.dump(r, open(f'{FOTOS}/f{k:03d}.json', 'w')); print(k, end=' ', flush=True)
        b.close()
