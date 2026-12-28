"""Optional offline WebKitGTK smoke test, independent of the Apple project."""
from pathlib import Path
import json
import time
import gi

gi.require_version("Gtk", "3.0")
gi.require_version("WebKit2", "4.0")
from gi.repository import GLib, Gtk, WebKit2 as W

base = Path("docs").resolve().as_uri() + "/"
win = Gtk.Window()
win.set_default_size(390, 844)
web = W.WebView()
win.add(web)
problems = []


def loaded(_, resource, request):
    url = request.get_uri()
    if not url.startswith((base, "data:", "blob:")):
        problems.append("Unexpected request " + url[:100])


def wait(check, timeout=75):
    context = GLib.MainContext.default()
    stop = time.monotonic() + timeout
    while not check():
        if time.monotonic() > stop:
            raise TimeoutError("WebKit did not settle at " + web.get_uri())
        if problems:
            raise RuntimeError(problems)
        context.iteration(False)
        time.sleep(0.003)


def js(expression):
    result = []

    def receive(view, data):
        try:
            value = view.evaluate_javascript_finish(data).to_string()
            result.append(json.loads(value))
        except Exception as error:
            problems.append(str(error))

    web.evaluate_javascript("JSON.stringify((" + expression + ") ?? null)",
                            -1, None, None, None, receive)
    wait(lambda: bool(result))
    return result[0]


web.get_user_content_manager().add_script(W.UserScript.new("""
    window.failures=[];
    addEventListener('error', e=>failures.push(String(e.message||'resource failed')),true);
    addEventListener('unhandledrejection', e=>failures.push(String(e.reason)));
    const error=console.error;
    console.error=(...args)=>{failures.push(String(args[0]).slice(0,260));error(...args)};
""", W.UserContentInjectedFrames.TOP_FRAME, W.UserScriptInjectionTime.START, None, None))
web.get_settings().set_enable_webgl(True)
web.get_settings().set_allow_file_access_from_file_urls(True)
web.get_settings().set_hardware_acceleration_policy(W.HardwareAccelerationPolicy.ALWAYS)
web.connect("resource-load-started", loaded)
web.connect("web-process-terminated", lambda _, why: problems.append(str(why)))
win.show_all()
try:
    print("WebKitGTK", W.get_major_version(), W.get_minor_version(), W.get_micro_version())
    for key, stems, width in [
        ("coral-vase", 6, 1600), ("lotus", 3, 1600), ("4", 7, 1200),
        ("ivy-basket", 13, 1600), ("freckle-vase", 6, 1600),
    ]:
        url = base + "studio.html?test=" + key + "#" + key
        web.load_uri(url)
        wait(lambda: web.get_uri() == url and not web.is_loading())
        wait(lambda: js("""!document.querySelector('#boot,#stage[aria-busy=true]') &&
                           document.querySelector('#lighting')?.dataset.state==='ready'"""))
        assert int(js("document.querySelector('#tabs b').textContent")) == stems
        assert not js("failures"), js("failures")
        js("""[...document.querySelectorAll('[data-act=export]')].find(el=>el.offsetWidth).click()""")
        wait(lambda: js("document.querySelector('#modal img')?.naturalWidth") == width)
        assert js("document.querySelector('#modal img').naturalHeight") == 1600
        assert js("document.querySelector('#modal img').src.length") > 120000
        assert not js("failures"), js("failures")
        assert not problems, problems
        print("PASS", key, width, "x 1600")
finally:
    win.destroy()
