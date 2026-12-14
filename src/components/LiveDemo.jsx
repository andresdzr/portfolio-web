import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { agent } from '../data/content';

const ease = [0.16, 1, 0.3, 1];
const API = import.meta.env.VITE_DEMO_API_URL; // e.g. https://xxxx.execute-api.eu-west-1.amazonaws.com
const POLL_MS = 3000;
const GIVE_UP_MS = 6 * 60 * 1000;

// The stages a visitor watches. `phase` values come from GET /demo/status/{id}.
const STAGES = [
  { phase: 'injected', label: 'Fault injected', note: 'Traffic hits the broken API' },
  { phase: 'alarm', label: 'Alarm fired', note: 'CloudWatch → EventBridge' },
  { phase: 'diagnosing', label: 'Agent investigating', note: 'Tools, runbooks, Bedrock' },
  { phase: 'done', label: 'Diagnosis ready', note: 'Stored and sent to Telegram' },
];
const CONFIDENCE = { alta: 'high', media: 'medium', baja: 'low' };
const CATEGORY = { error_codigo: 'code error', permisos: 'permissions', dependencia: 'dependency', configuracion: 'configuration', desconocido: 'unknown' };
const ORDER = ['injected', 'alarm', 'diagnosing', 'done', 'fixed'];

const FAULTS = [
  { id: 'timeout', label: 'Timeout', text: 'The function calls a slow dependency and runs out of time.' },
  { id: 'iam', label: 'Missing permission', text: 'The code needs an IAM action its role does not have.' },
  { id: 'throttle', label: 'Throttling', text: 'The function is throttled to zero concurrent executions.' },
];

// API contract (backend built in phase 7 of aws-incident-agent):
//   POST /demo/break {fault}  -> 202 {incident_id}            demo started
//                             -> 409 {incident_id}            another demo is running: follow it
//                             -> 429 {}                       daily quota used up
//   GET  /demo/status/{id}    -> {fault, phase, started_at, alarm_at?, diagnosis?}
//        diagnosis = {categoria, confianza, causa_probable, evidencias[], solucion_propuesta,
//                     runbook, latencia_ms, coste_usd, herramientas[]}
// Without VITE_DEMO_API_URL, the buttons replay a recorded run instead (clearly labelled).

function useElapsed(running, startedAt) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);
  return startedAt ? Math.max(0, (now - startedAt) / 1000) : 0;
}

export default function LiveDemo() {
  const live = Boolean(API);
  const [fault, setFault] = useState(null);
  const [phase, setPhase] = useState(null);
  const [diagnosis, setDiagnosis] = useState(null);
  const [message, setMessage] = useState('');
  const [startedAt, setStartedAt] = useState(null);
  const [finalSeconds, setFinalSeconds] = useState(null);
  const [replaying, setReplaying] = useState(false);
  const timers = useRef([]);

  const running = phase !== null && !['done', 'fixed', 'error'].includes(phase);
  const elapsed = useElapsed(running, startedAt);
  // a replay compresses the ~80 s wait for the alarm into its first 4.2 s
  const shownSeconds = finalSeconds ?? (replaying ? Math.min(elapsed * 19, 80) + Math.max(0, elapsed - 4.2) : elapsed);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const reset = (f) => {
    clearTimers();
    setFault(f);
    setDiagnosis(null);
    setMessage('');
    setFinalSeconds(null);
    setStartedAt(Date.now());
    setPhase('injected');
  };

  // Replay: the same stages, with a recorded result, 80 s of waiting compressed to a few seconds.
  const replay = (f) => {
    reset(f);
    setReplaying(true);
    const r = agent.results.find((x) => x.fault === f);
    const at = (ms, fn) => timers.current.push(setTimeout(fn, ms));
    at(2600, () => setPhase('alarm'));
    at(4200, () => setPhase('diagnosing'));
    at(4200 + r.seconds * 1000, () => {
      setPhase('done');
      setFinalSeconds(80 + r.seconds);
      setDiagnosis({
        categoria: r.category,
        confianza: 'alta',
        causa_probable: r.finding,
        evidencias: [],
        runbook: r.runbook,
        latencia_ms: r.seconds * 1000,
        coste_usd: r.cost,
        herramientas: Array.from({ length: r.tools }),
      });
    });
  };

  const follow = (id, t0) => {
    const poll = async () => {
      if (Date.now() - t0 > GIVE_UP_MS) {
        setPhase('error');
        setMessage('No diagnosis after 6 minutes. The service repairs itself anyway; try again later.');
        return;
      }
      try {
        const res = await fetch(`${API}/demo/status/${encodeURIComponent(id)}`);
        if (!res.ok) throw new Error(String(res.status));
        const s = await res.json();
        if (s.fault) setFault(s.fault);
        if (s.started_at) setStartedAt(Date.parse(s.started_at));
        setPhase(s.phase);
        if (s.diagnosis) {
          setDiagnosis(s.diagnosis);
          if (s.started_at && s.diagnosed_at) setFinalSeconds((Date.parse(s.diagnosed_at) - Date.parse(s.started_at)) / 1000);
          return;
        }
      } catch {
        // a missed poll is not fatal: try again on the next tick
      }
      timers.current.push(setTimeout(poll, POLL_MS));
    };
    poll();
  };

  const start = async (f) => {
    if (!live) return replay(f);
    reset(f);
    setReplaying(false);
    try {
      const res = await fetch(`${API}/demo/break`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fault: f }),
      });
      if (res.status === 429) {
        setPhase('error');
        setMessage('Today’s demos are used up (it costs real money). Below is a recorded run instead.');
        timers.current.push(setTimeout(() => replay(f), 2500));
        return;
      }
      const body = await res.json();
      if (res.status === 409) setMessage('Another visitor’s demo is running. You are watching that one.');
      else if (!res.ok) throw new Error(String(res.status));
      follow(body.incident_id, Date.now());
    } catch {
      setPhase('error');
      setMessage('The demo could not start. Showing a recorded run instead.');
      timers.current.push(setTimeout(() => replay(f), 2500));
    }
  };

  const reached = (p) => phase && ORDER.indexOf(phase) >= ORDER.indexOf(p);

  return (
    <div className="demo">
      <div className="demo__controls">
        <p className="text-slate-300 max-w-[52ch]">
          {live
            ? 'Pick a fault. It breaks the demo API for real; the agent finds out on its own. The service repairs itself a few minutes later.'
            : 'Pick a fault to replay a recorded run, with the waiting for the alarm shortened. The live endpoint is being wired up.'}
        </p>
        <div className="demo__buttons" role="group" aria-label="Choose a fault">
          {FAULTS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`demo-btn${fault === f.id ? ' is-active' : ''}`}
              disabled={running}
              onClick={() => start(f.id)}
            >
              <span className="demo-btn__label">{f.label}</span>
              <span className="demo-btn__text">{f.text}</span>
            </button>
          ))}
        </div>
        {!live && <p className="t-small text-slate-400">Replay mode · recorded on 2026-12-12</p>}
      </div>

      <div className="demo__screen panel panel--lit" data-ui>
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="role-title">Incident timeline</h3>
          <span className="demo__clock" aria-live="off">{phase ? `${shownSeconds.toFixed(0)} s` : '0 s'}</span>
        </div>

        <ol className="demo__stages">
          {STAGES.map((s) => {
            const done = reached(s.phase);
            const current = phase === s.phase && running;
            return (
              <li key={s.phase} className={`demo-stage${done ? ' is-done' : ''}${current ? ' is-current' : ''}`}>
                <span className="demo-stage__dot" aria-hidden="true" />
                <span className="text-white">{s.label}</span>
                <span className="t-small text-slate-400">{s.note}</span>
              </li>
            );
          })}
        </ol>

        {message && <p className="mt-4 t-small text-[var(--lilac)]" role="status">{message}</p>}

        <AnimatePresence>
          {diagnosis && (
            <motion.div
              className="demo__result"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease }}
            >
              <p className="t-small text-slate-400">
                Category <span className="text-white font-semibold">{CATEGORY[diagnosis.categoria] ?? diagnosis.categoria}</span> · confidence {CONFIDENCE[diagnosis.confianza] ?? diagnosis.confianza}
              </p>
              <p className="mt-3 text-slate-100">{diagnosis.causa_probable}</p>
              {diagnosis.evidencias?.length > 0 && (
                <ul className="mt-3 grid gap-1">
                  {diagnosis.evidencias.slice(0, 3).map((e) => (
                    <li key={e}><code className="demo__evidence">{e}</code></li>
                  ))}
                </ul>
              )}
              {diagnosis.solucion_propuesta && <p className="mt-3 text-slate-300">{diagnosis.solucion_propuesta}</p>}
              <p className="mt-4 t-small text-slate-400">
                {diagnosis.runbook && <>Runbook <span className="text-[var(--lilac)]">{diagnosis.runbook}</span> · </>}
                {(diagnosis.latencia_ms / 1000).toFixed(1)} s · {diagnosis.herramientas?.length ?? 0} tool calls · ${Number(diagnosis.coste_usd).toFixed(4)}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
        {!phase && <p className="mt-6 t-small text-slate-400">Waiting for a fault.</p>}
      </div>
    </div>
  );
}
