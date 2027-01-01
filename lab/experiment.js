const el = id => document.getElementById(id);
const freq = el('freq'), run = el('run'), stop = el('stop'), reset = el('reset');
const status = el('status');
let runtime, active;

function plot(id, input, output, spectrum = false) {
  const c = el(id).getContext('2d');
  c.clearRect(0, 0, 640, 260);
  c.font = '21px system-ui';
  c.fillStyle = '#a9c5d9';
  const X = t => 52 + 558 * t;
  const Y = a => spectrum ? 214 - 185*a : 118 - 94*a;
  c.lineWidth = 1;
  c.strokeStyle = '#334c5f';
  c.beginPath();
  for (let i = 0; i <= 4; i++) {
    c.moveTo(X(i/4), 18); c.lineTo(X(i/4), 218);
    c.fillText(String(i), X(i/4)-6, 248);
  }
  for (const a of (spectrum ? [0, .5, 1] : [-1, 0, 1])) {
    c.moveTo(52,Y(a)); c.lineTo(610,Y(a)); c.fillText(String(a), 5,Y(a)+7);
  }
  c.stroke();
  function draw(values, model) {
    c.beginPath();
    c.setLineDash(model ? [9, 6] : []);
    c.strokeStyle = model ? '#ffc47b' : '#70e4c7';
    c.lineWidth = spectrum ? 7 : 4;
    if (spectrum) {
      // One-sided 256-point DFT. Offset the bars slightly to show both amplitudes.
      for (let k = 1; k < 128; k++) {
        let re = 0, im = 0;
        for (let i = 0; i < 256; i++) {
          const phase = 2*Math.PI*k*i/256;
          re += values[i]*Math.cos(phase); im -= values[i]*Math.sin(phase);
        }
        const x = X(k/128) + (model ? -5 : 5);
        c.moveTo(x,Y(0)); c.lineTo(x,Y(Math.hypot(re,im)/128));
      }
    } else {
      for (let i = 0; i <= 32; i++) c.lineTo(X(i/32), Y(values[i]));
    }
    c.stroke(); c.setLineDash([]);
  }
  draw(input, true);
  if (output) draw(output, false);
}

const sine = (f, i) => i < 0 ? 0 : Math.sin(2*Math.PI*f*i/8000);
const expected = f => Math.cos(Math.PI*f/8000)/Math.SQRT2;
function display(samples) {
  const f = Number(freq.value);
  const model = Array.from({length:256}, (_,i) => sine(f,i+64));
  plot('time', model, samples);
  plot('spectrum', model, samples, true);
  el('expected').value = expected(f).toFixed(8);
  if (!samples) {
    el('measured').value = el('error').value = '—';
    status.textContent = 'Input preview · Run to load GNU Radio 4 and measure the output.';
  }
}

async function loadRuntime() {
  if (!crossOriginIsolated) throw Error('Use the provided server with COOP and COEP headers.');
  const {default: create} = await import('./wasm/gr4cp_wasm.mjs');
  const module = await create();
  if (module.initialize().status !== 200) throw Error('GNU Radio initialization failed');
  return module;
}

async function measure(f, signal) {
  runtime ??= loadRuntime();
  const m = await runtime;
  signal.throwIfAborted();
  const response = await fetch('./fir.yaml', {signal});
  if (!response.ok) throw Error('Cannot load fir.yaml');
  const grc = (await response.text()).replace('tone_frequency: !!float32 1000.0',
    'tone_frequency: !!float32 ' + f + '.0');
  function request(method, path, body) {
    const res = m.handleRequest(method, path, body ? JSON.stringify(body) : '');
    if (res.status >= 400) throw Error(res.body.slice(0,240));
    return res.body ? JSON.parse(res.body) : null;
  }
  const path = '/sessions/' + request('POST','/sessions',{name:'FIR',grc}).id;
  let running = false;
  try {
    request('POST', path+'/start', {});
    running = true;
    status.textContent = 'Measuring ' + f + ' Hz in GNU Radio 4 · WebAssembly';
    let data;
    const deadline = performance.now()+10000;
    while (running) {
      await new Promise(resolve => setTimeout(resolve,20));
      signal.throwIfAborted();
      if (performance.now()>deadline) throw Error('Timed out. Keep this tab visible and retry.');
      // Studio removes snapshots on completion. Retain the first complete measurement window.
      if (!data) {
        const key = m.studioSinkEndpoints()[0];
        const frame = key && m.studioSinkSnapshot(key)?.payload;
        if (frame?.endsWith('}')) {
          const samples = JSON.parse(frame).data[0];
          if (samples.length >= 8064) data = samples.slice(0,8064);
        }
      }
      const state = request('GET',path);
      running = state.state !== 'stopped';
      if (state.last_error) throw Error(state.last_error);
      if (!running && state.completion_reason !== 'completed') throw Error('Incomplete graph');
    }
    if (!data || !data.every(Number.isFinite)) throw Error('Missing samples. Keep this tab visible and retry.');
    return data;
  } finally {
    if (running) request('POST',path+'/stop',{});
    request('DELETE',path);
  }
}

run.onclick = async () => {
  display();
  const f = Number(freq.value);
  active = new AbortController();
  run.disabled = freq.disabled = reset.disabled = true;
  stop.disabled = false;
  status.textContent = 'Loading GNU Radio 4…';
  try {
    const data = await measure(f, active.signal);
    const samples = data.slice(64);
    const rms = Math.sqrt(samples.reduce((s,x)=>s+x*x,0)/samples.length);
    const peak = Math.max(...data.map((x,i)=>Math.abs(x-(sine(f,i)+sine(f,i-1))/2)));
    display(samples);
    el('measured').value = rms.toFixed(8);
    el('error').value = peak.toExponential(2);
    const ok = peak <= 1e-6 && Math.abs(rms-expected(f)) <= 1e-6;
    status.textContent = (ok ? 'Pass' : 'Mismatch') + ' · 8,000 samples · GNU Radio 4 WASM';
  } catch (e) {
    status.textContent = active.signal.aborted ? 'Stopped' : 'Error: ' + e.message;
  } finally {
    active = null;
    stop.disabled = true;
    run.disabled = freq.disabled = reset.disabled = false;
  }
};
stop.onclick = () => active?.abort();
reset.onclick = () => { freq.value = '1000'; display(); };
freq.onchange = () => display();
display();

// MyST reserves a fixed aspect ratio. On narrow screens the charts stack.
if (window.frameElement) {
  const frame = window.frameElement;
  new ResizeObserver(() => {
    frame.parentElement.style.paddingBottom = Math.ceil(document.querySelector('main').getBoundingClientRect().height) + 'px';
  }).observe(document.querySelector('main'));
}
