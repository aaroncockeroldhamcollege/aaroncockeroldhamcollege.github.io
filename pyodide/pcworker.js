/* Oldham College Digital Labs - Python course runner (Pyodide). Runs a learner's code in a fresh namespace, then the checks. */
const BASE=self.location.href.replace(/[^/]*$/,'');
importScripts(BASE+'pyodide.js');
let PY=null,ready=null;
function boot(){if(!ready)ready=(async()=>{PY=await loadPyodide({indexURL:BASE});PY.runPython(`
import sys, io, json, traceback, os
os.makedirs("/home/pyodide", exist_ok=True); os.chdir("/home/pyodide")
def _oc_run(code, inputs, tests, files):
    for n, t in (files or {}).items():
        with open(n, "w") as f: f.write(t)
    buf = io.StringIO(); old = sys.stdout; sys.stdout = buf
    q = list(inputs or [])
    def _inp(p=""):
        print(p, end="")
        if not q: raise EOFError("input() was called more times than this test types in")
        v = q.pop(0); print(v); return v
    g = {"__name__": "__main__", "input": _inp}
    err = None; line = None; fail = None
    try:
        exec(compile(code, "<your code>", "exec"), g)
    except BaseException as e:
        for fr in traceback.extract_tb(e.__traceback__):
            if fr.filename == "<your code>": line = fr.lineno
        if isinstance(e, SyntaxError): line = e.lineno
        err = type(e).__name__ + ": " + str(e)
    finally:
        sys.stdout = old
    out = buf.getvalue()
    if err is None and tests:
        g["_out"] = out
        g["_o"] = buf.getvalue
        sys.stdout = buf
        try:
            exec(tests, g)
        except AssertionError as e:
            fail = str(e) or "One of the checks did not pass."
        except BaseException as e:
            fail = "The check could not run: " + type(e).__name__ + ": " + str(e)
        finally:
            sys.stdout = old
        out = buf.getvalue()
    return json.dumps({"out": out, "err": err, "line": line, "fail": fail})
`);return true;})();return ready;}
self.onmessage=async e=>{const m=e.data;
  if(m.t==='boot'){try{await boot();self.postMessage({t:'booted'});}catch(x){self.postMessage({t:'bootfail',err:String(x)});}return;}
  if(m.t==='run'){try{await boot();const f=PY.globals.get('_oc_run');const r=f(m.code,PY.toPy(m.inputs||[]),m.tests||'',PY.toPy(m.files||{}));self.postMessage({t:'res',id:m.id,r:JSON.parse(r)});}
    catch(x){self.postMessage({t:'res',id:m.id,r:{out:'',err:String(x),fail:null}});}}};
