"""Recorre lo principal de la versión compilada en celular y computadora.

Uso: npm run compilar, y luego python scripts/recorrer.py [carpeta de capturas]
Necesita Python con playwright y su Chromium; por eso no corre en CI.
"""
import functools
import http.server
import json
import pathlib
import shutil
import sys
import tempfile
import threading

from playwright.sync_api import expect, sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent


class Silencio(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.webmanifest': 'application/manifest+json'}

    def log_message(self, *args):
        pass


def quieta(pagina):
    pagina.wait_for_selector('canvas[data-quieto="true"]', timeout=60000)


def recorrer(navegador, base, ancho, alto, capturas):
    contexto = navegador.new_context(viewport={'width': ancho, 'height': alto}, locale='es-PE',
                                     has_touch=ancho < 900, is_mobile=ancho < 900, accept_downloads=True)
    pagina = contexto.new_page()
    consola, fuera = [], []
    pagina.on('console', lambda m: m.type in ('error', 'warning') and 'GPU stall' not in m.text and consola.append(m.text))
    pagina.on('pageerror', lambda e: consola.append(str(e)))
    pagina.on('request', lambda r: not r.url.startswith((base, 'data:', 'blob:')) and fuera.append(r.url))
    pagina.goto(base)
    quieta(pagina)

    def sin_desborde(donde):
        sobra = pagina.evaluate('document.documentElement.scrollWidth - innerWidth')
        assert sobra <= 0, f'{ancho}: desborda {sobra} px en {donde}'

    def foto(nombre):
        if capturas:
            pagina.screenshot(path=str(capturas / f'{nombre}-{ancho}.png'))

    sin_desborde('entrenador')
    foto('entrenador')
    aprobar = pagina.get_by_role('button', name='Aprobar 62.5 kg')
    expect(aprobar).to_be_in_viewport()
    pagina.get_by_role('button', name='Sentadilla: 60 kg').click()
    quieta(pagina)
    foto('separada')
    pagina.get_by_role('button', name='Sentadilla: 60 kg').click()
    aprobar.focus()
    pagina.keyboard.press('Enter')
    expect(pagina.get_by_role('status')).to_contain_text('Aprobada: 62.5 kg')
    pagina.wait_for_timeout(250)
    foto('entrando')
    quieta(pagina)
    foto('aprobada')

    pagina.get_by_role('button', name='Corregir').click()
    pagina.get_by_role('button', name='Guardar mi carga').click()
    expect(pagina.get_by_role('dialog').get_by_role('alert')).to_contain_text('Motivo')
    pagina.get_by_label('Motivo').fill('<img src=x onerror=alert(1)>')
    pagina.get_by_role('button', name='Guardar mi carga').click()
    assert pagina.locator('main img').count() == 0, 'el texto de la persona se pintó como HTML'

    pagina.get_by_role('button', name='Alumno', exact=True).click()
    sin_desborde('alumno')
    quieta(pagina)
    foto('alumno-inicio')
    ultimo = pagina.get_by_role('button', name='9', exact=True).bounding_box()
    barra_de_abajo = pagina.locator('.acciones').bounding_box()
    assert ancho >= 900 or ultimo['y'] + ultimo['height'] <= barra_de_abajo['y'] + 8, 'los números quedan tapados'
    for serie in (1, 2, 3):
        pagina.get_by_role('button', name='8', exact=True).click()
        anotar = pagina.get_by_role('button', name=f'Anotar serie {serie}: 8')
        expect(anotar).to_be_in_viewport()
        if serie == 2:
            foto('alumno')
        anotar.click()
    expect(pagina.get_by_role('status')).to_contain_text('8-8-8')

    pagina.get_by_role('button', name='Corregir lo de hoy').click()
    pagina.get_by_label('Me dolió').check()
    sin_desborde('corregir')
    pagina.get_by_role('button', name='Guardar sesión').click()
    expect(pagina.locator('.historial li').first).to_contain_text('8-8-8 dolor')

    otra = contexto.new_page()
    otra.goto(base)
    otra.get_by_role('button', name='Press de banca').click()
    otra.get_by_label('Me dolió').check()
    otra.get_by_role('button', name='8', exact=True).click()
    otra.get_by_role('button', name='Anotar serie 1: 8').click()
    expect(pagina.get_by_role('status')).to_contain_text('otra pestaña')
    otra.close()

    pagina.get_by_role('button', name='Remo con barra').click()
    pagina.get_by_role('button', name='Entrenador', exact=True).click()
    expect(pagina.get_by_role('alert').first).to_contain_text('profesional de salud')
    sin_desborde('dolor')
    foto('dolor')

    with pagina.expect_download() as bajada:
        pagina.get_by_role('button', name='Exportar archivo').click()
    exportado = json.loads(pathlib.Path(bajada.value.path()).read_text(encoding='utf-8'))
    assert exportado['formato'] == 'un-disco-mas'
    assert 'ejemplo-inventado' in bajada.value.suggested_filename
    selector = pagina.locator('input[type=file]')
    selector.set_input_files({'name': 'malo.json', 'mimeType': 'application/json', 'buffer': b'{'})
    expect(pagina.get_by_role('alert').filter(has_text='dañado')).to_be_visible()

    def mandar(datos):
        selector.set_input_files({'name': 'llega.json', 'mimeType': 'application/json', 'buffer': json.dumps(datos).encode()})

    del_alumno = json.loads(json.dumps(exportado))
    del_alumno['plan']['ejercicios'][0]['cargaActual'] = 100
    pagina.get_by_role('button', name='Importar lo de mi alumno').scroll_into_view_if_needed()
    mandar(del_alumno)
    expect(pagina.get_by_role('status')).to_contain_text('se ignoró')

    cruzado = json.loads(json.dumps(exportado))
    cruzado['plan']['ejercicios'][0]['cargaActual'] = 65
    cruzado['plan']['anteriores'] = []
    cruzado['decisiones'].append({**cruzado['decisiones'][-1], 'motivoCorreccion': 'desde el otro equipo'})
    with pagina.expect_file_chooser() as elector:
        pagina.get_by_role('button', name='Importar de mi otro equipo').click()
    elector.value.set_files({'name': 'otro.json', 'mimeType': 'application/json', 'buffer': json.dumps(cruzado).encode()})
    cruce = pagina.get_by_role('dialog', name='Los dos planes cambiaron por separado')
    expect(cruce).to_contain_text('65 kg')
    sin_desborde('planes cruzados')
    foto('cruce')
    cruce.get_by_role('button', name='Usar el del archivo').click()
    expect(pagina.get_by_role('status')).to_contain_text('Quedó el plan del archivo')
    pagina.get_by_role('navigation').get_by_role('button', name='Sentadilla').click()
    pagina.get_by_role('button', name='Decidir la carga').click()
    pagina.get_by_label('Motivo').fill('Después de juntar')
    pagina.get_by_role('button', name='Guardar mi carga').click()
    expect(pagina.locator('.decisiones li').first).to_contain_text('Después de juntar')
    expect(pagina.get_by_text('desde el otro equipo')).to_have_count(1)

    pagina.on('dialog', lambda d: d.accept())
    pagina.locator('summary').click()
    with pagina.expect_event('dialog') as pregunta:
        pagina.get_by_role('button', name='Quitar').click()
    assert 'Vas a quitar' in pregunta.value.message
    pagina.get_by_role('button', name='Empezar mi plan').click()
    expect(pagina.get_by_text('La barra está vacía')).to_be_visible()
    pagina.get_by_label('Ejercicio', exact=True).fill('Sentadilla frontal')
    pagina.get_by_label('Reps mínimas').fill('1')
    pagina.get_by_label('Reps máximas').fill('5')
    pagina.get_by_label('De quién es el plan').fill('Ana')
    pagina.get_by_role('button', name='Agregar ejercicio').click()
    expect(pagina.get_by_role('status')).to_contain_text('Plan guardado')
    pagina.locator('summary').click()
    pagina.get_by_role('button', name='Guardar datos del plan').click()
    expect(pagina.get_by_role('heading', level=1)).to_contain_text('Ana')
    sin_desborde('plan')
    foto('plan')
    pagina.get_by_role('button', name='Alumno', exact=True).click()
    pagina.get_by_label('Otra').press_sequentially('12')
    expect(pagina.get_by_role('button', name='Anotar serie 1: 12')).to_be_visible()

    pagina.evaluate('navigator.serviceWorker.ready')
    pagina.wait_for_function('navigator.serviceWorker.controller !== null')
    contexto.set_offline(True)
    pagina.reload()
    quieta(pagina)
    expect(pagina.get_by_role('button', name='Sentadilla frontal', exact=True)).to_be_visible()
    expect(pagina.get_by_role('button', name='Alumno', exact=True)).to_have_attribute('aria-pressed', 'true')

    alumno = navegador.new_context(viewport={'width': ancho, 'height': alto}).new_page()
    alumno.goto(base)
    quieta(alumno)
    alumno.evaluate('''() => {
      const lienzo = document.querySelector('canvas'), graficos = lienzo.getContext('webgl2').getExtension('WEBGL_lose_context')
      lienzo.addEventListener('webglcontextlost', () => { lienzo.dataset.quieto = 'perdido'; setTimeout(() => graficos.restoreContext(), 50) })
      graficos.loseContext() }''')
    alumno.wait_for_selector('canvas[data-quieto="perdido"]')
    quieta(alumno)
    alumno.get_by_role('button', name='Alumno', exact=True).click()
    with alumno.expect_file_chooser() as elector:
        alumno.get_by_role('button', name='Importar lo de mi entrenador').click()
    elector.value.set_files({'name': 'plan.json', 'mimeType': 'application/json', 'buffer': json.dumps(exportado).encode()})
    expect(alumno.get_by_role('status')).to_contain_text('Abierto')
    alumno.context.close()

    assert not consola, f'consola: {consola}'
    assert not fuera, f'llamadas fuera: {fuera}'
    contexto.close()
    print(f'{ancho}x{alto}: bien, también sin conexión')


def main():
    capturas = pathlib.Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
    if capturas:
        capturas.mkdir(parents=True, exist_ok=True)
    assert (RAIZ / 'dist' / 'index.html').exists(), 'falta dist; corre npm run compilar'
    with tempfile.TemporaryDirectory() as carpeta:
        shutil.copytree(RAIZ / 'dist', pathlib.Path(carpeta) / 'un-disco-mas')
        servidor = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Silencio, directory=carpeta))
        threading.Thread(target=servidor.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{servidor.server_port}/un-disco-mas/'
        with sync_playwright() as p:
            navegador = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
            recorrer(navegador, base, 360, 640, capturas)
            recorrer(navegador, base, 1280, 800, capturas)
            navegador.close()
            sin3d = p.chromium.launch(args=['--disable-webgl', '--disable-3d-apis'])
            pagina = sin3d.new_page(viewport={'width': 360, 'height': 640})
            pagina.goto(base)
            plana = pagina.locator('.barra-plana').bounding_box()
            escenario = pagina.locator('.escenario').bounding_box()
            assert plana['y'] + plana['height'] <= escenario['y'] + escenario['height'], 'la barra plana se sale'
            print('sin 3D: la barra plana se ve dentro de su sitio')
            sin3d.close()
        servidor.shutdown()


if __name__ == '__main__':
    main()
