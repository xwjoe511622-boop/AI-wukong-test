'use client'

import { useEffect, useRef } from 'react'

/**
 * 活的小石猴：只用一张图，用程序让它呼吸、眨眼、摇尾巴、头和眼珠跟着手指转，说话时嘴会动。
 * 不是视频也不是 3D 模型，所以很轻。图里飘着的碎石是单独的小图，各自悬浮。
 * mood：calm 平常；rush 着急（连蹦、金光变躁）；happy 高兴（尾巴摇得快）；sleepy 打瞌睡。
 * talking 为 true 时嘴和头会跟着说话的节奏动。
 */
const BASE = '/assets/monkey/'
const SHARDS: { src: string; x: number; y: number; w: number }[] = [{ src: 'shard0.webp', x: 0.9240, y: 0.2278, w: 0.0262 }, { src: 'shard1.webp', x: 0.1432, y: 0.2700, w: 0.0402 }, { src: 'shard2.webp', x: 0.1808, y: 0.3035, w: 0.0454 }, { src: 'shard3.webp', x: 0.8437, y: 0.4148, w: 0.0576 }, { src: 'shard4.webp', x: 0.2908, y: 0.4803, w: 0.0498 }, { src: 'shard5.webp', x: 0.0803, y: 0.5488, w: 0.0620 }, { src: 'shard6.webp', x: 0.1223, y: 0.6041, w: 0.0288 }, { src: 'shard7.webp', x: 0.8777, y: 0.7023, w: 0.0507 }, { src: 'shard8.webp', x: 0.1004, y: 0.7409, w: 0.0594 }, { src: 'shard9.webp', x: 0.9039, y: 0.7547, w: 0.0297 }, { src: 'shard10.webp', x: 0.8472, y: 0.7686, w: 0.0271 }]
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}'
const FS = `precision mediump float;varying vec2 v;uniform sampler2D tex;uniform float t,blink,squash,breath,glow,nod,talk,happy;uniform vec2 tilt,gaze;
const float AR=916./1099.;
float blob(vec2 p,vec2 c,float r){vec2 d=(p-c)*vec2(AR,1.);return exp(-dot(d,d)/(r*r));}
vec2 rot(vec2 p,vec2 c,float a){vec2 d=(p-c)*vec2(AR,1.);float s=sin(a),k=cos(a);d=vec2(d.x*k-d.y*s,d.x*s+d.y*k);return c+d/vec2(AR,1.);}
vec2 look(vec2 p,vec2 c,vec2 r){vec2 e=(p-c)/r;float d=dot(e,e);float m=max(0.,1.-d);return p-gaze*r*.30*m*m;}
vec4 eye(vec4 col,vec2 p,vec2 c,vec2 r,vec2 sk){vec2 e=(p-c)/r;float d=length(e);if(d>1.2||blink<.01)return col;
 // 眼皮从上往下盖：皮肤色带一点明暗，下缘一道睫毛线
 float lid=mix(-1.2,.50,blink)+(1.-e.x*e.x)*.22*blink;
 float inside=smoothstep(1.02,.90,d);float cover=smoothstep(lid+.07,lid-.07,e.y)*inside;
 vec4 ck=(texture2D(tex,sk)+texture2D(tex,sk+vec2(.008,0.))+texture2D(tex,sk+vec2(-.008,.004))+texture2D(tex,sk+vec2(0.,.008)))*.25;vec3 skin=ck.rgb/max(ck.a,.001)*mix(.80,1.02,smoothstep(-1.1,.7,e.y));skin*=1.-.16*d*d;
 float lash=smoothstep(.16+.14*blink,.02,abs(e.y-lid))*inside*step(.05,blink);float under=smoothstep(lid,lid+.5,e.y)*inside*smoothstep(.75,1.,blink);col.rgb=mix(col.rgb,ck.rgb,under);
 col.rgb=mix(col.rgb,skin*col.a,cover);col.rgb=mix(col.rgb,vec3(.20,.09,.05)*col.a,lash*.85);return col;}
void main(){vec2 p=v;
 // 被点或喂食时的挤压回弹：以脚下为支点
 float s=squash;p.y=.97-(.97-p.y)/(1.-s*.10);p.x=.5+(p.x-.5)/(1.+s*.07);
 // 呼吸：胸口上下起伏，头跟着一点
 float chest=blob(p,vec2(.60,.56),.26);p.y+=breath*.006*chest;
 float head=blob(p,vec2(.615,.335),.30);
 // 头跟着手指转：头部区域绕脖子旋转，再做一点立体视差
 p=rot(p,vec2(.60,.50),-(tilt.x*.16+nod*.10)*head);
 p-=vec2(tilt.x*.030,tilt.y*.022)*head;p-=vec2(tilt.x*.008,tilt.y*.006)*(1.-head);
 // 头顶的毛
 float hair=smoothstep(.26,.06,p.y)*smoothstep(.30,.50,p.x);p.x+=sin(t*2.4+p.y*30.)*.0035*hair;
 // 尾巴摆动：离尾根越远摆得越大
 float tail=smoothstep(.36,.20,p.x)*smoothstep(.66,.50,p.y);p.x+=sin(t*(1.9+happy*4.)+p.y*5.)*(.016+happy*.010)*tail*(.66-p.y)*3.;
 // 耳朵抖
 float ear=blob(p,vec2(.38,.32),.07)+blob(p,vec2(.90,.38),.06);p.x+=sin(t*9.)*.004*ear*step(.86,sin(t*.7));
 // 说话：下巴往下带一点
 p.y-=talk*.006*smoothstep(.462,.50,p.y)*blob(p,vec2(.62,.505),.075);
 // 尾巴高兴时摇得更快已在上面；这里让眼珠看向手指
 vec2 q=look(look(p,vec2(.5520,.3625),vec2(.045,.0345)),vec2(.7293,.3880),vec2(.044,.0325));
 vec4 col=texture2D(tex,q);if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)col=vec4(0.);
 // 说话时嘴张开一条缝
 vec2 mo=(p-vec2(.6175,.4650))/vec2(.024,.0035+.0105*talk);float mouth=smoothstep(1.,.55,length(mo))*smoothstep(.06,.3,talk);
 col.rgb=mix(col.rgb,vec3(.30,.08,.07)*col.a,mouth*.92);
 col=eye(col,p,vec2(.5520,.3625),vec2(.045,.0345),vec2(.575,.432));col=eye(col,p,vec2(.7293,.3880),vec2(.044,.0325),vec2(.690,.440));
 // 金光脉动
 float lum=dot(col.rgb,vec3(.3,.5,.2));col.rgb+=col.rgb*pow(lum,3.)*(.18+.14*sin(t*2.2)+glow*.9);
 gl_FragColor=col;}`
const UNIFORMS = ['t', 'blink', 'squash', 'breath', 'glow', 'nod', 'talk', 'happy', 'tilt', 'gaze'] as const
export type MonkeyMood = 'calm' | 'rush' | 'happy' | 'sleepy'

export function StoneMonkey({ mood = 'calm', talking = false, onPoke, className = '' }: { mood?: MonkeyMood; talking?: boolean; onPoke?: () => void; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // 每一帧都要读的最新状态，不触发重绘
  const live = useRef({ mood, talking, onPoke })
  live.current = { mood, talking, onPoke }
  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current
    if (!box || !canvas) return
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true })
    if (!gl) return
    const compile = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(program); gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const attr = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(attr); gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
    const U = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(program, n)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    let ready = false, disposed = false
    const image = new Image()
    image.onload = () => {
      if (disposed) return
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      ready = true
    }
    image.src = `${BASE}body.webp`
    const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.max(2, Math.round(r.width * d)); canvas.height = Math.max(2, Math.round(r.height * d)); gl.viewport(0, 0, canvas.width, canvas.height) }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(canvas)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const tilt = { x: 0, y: 0 }, want = { x: 0, y: 0 }, gaze = { x: 0, y: 0 }
    let blink = 0, blinkAt = 1.5, blinkPhase = -1, squash = 0, squashV = 0, glow = 0, nod = 0, nodWant = 0, happy = 0, pet = 0
    let down: { x: number; y: number; px: number; py: number } | null = null, moved = false
    const hop = (power = 7) => { squashV -= power }
    const point = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height } }
    const look = (e: PointerEvent) => { const p = point(e); want.x = Math.max(-1, Math.min(1, (p.x - .6) * 2.2)); want.y = Math.max(-1, Math.min(1, (p.y - .35) * 2.2)); return p }
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY }; moved = false; look(e) }
    const onMove = (e: PointerEvent) => {
      if (!down && e.pointerType !== 'mouse') return
      const p = look(e)
      if (!down) return
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) moved = true
      // 在头上来回摸：眯眼、摇尾巴
      if (moved && p.x > .35 && p.x < .9 && p.y > .1 && p.y < .45) pet = Math.min(1.6, pet + Math.hypot(e.clientX - down.px, e.clientY - down.py) * .012)
      down.px = e.clientX; down.py = e.clientY
    }
    const onUp = (e: PointerEvent) => { if (!down) return; const tapped = !moved; down = null; if (e.pointerType !== 'mouse') { want.x = 0; want.y = 0 } if (tapped) { hop(8); glow = .8; try { navigator.vibrate?.(15) } catch {} live.current.onPoke?.() } }
    const onLeave = () => { want.x = 0; want.y = 0 }
    box.addEventListener('pointerdown', onDown); box.addEventListener('pointermove', onMove); box.addEventListener('pointerup', onUp); box.addEventListener('pointercancel', onUp); box.addEventListener('pointerleave', onLeave)
    // 自己找事做：歪头、东张西望、蹦一下；着急时连蹦
    let idleTimer: ReturnType<typeof setTimeout>
    const idle = () => {
      const m = live.current.mood
      if (!down && m !== 'sleepy' && !still) {
        const n = Math.random()
        if (m === 'rush') { hop(8); setTimeout(() => hop(7), 320) }
        else if (n < .35) { want.x = (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .5); want.y = (Math.random() - .5) * .6; setTimeout(() => { if (!down) { want.x = 0; want.y = 0 } }, 1400) }
        else if (n < .65) { nodWant = (Math.random() < .5 ? -1 : 1) * .9; setTimeout(() => { nodWant = 0 }, 900) }
        else if (n < .85) hop(4)
      }
      idleTimer = setTimeout(idle, (live.current.mood === 'rush' ? 1600 : 2800) + Math.random() * 3600)
    }
    idleTimer = setTimeout(idle, 2500)
    const t0 = performance.now()
    let last = t0, raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) { last = now; return }
      const dt = Math.min(.05, (now - last) / 1000); last = now
      const t = (now - t0) / 1000, { mood: m, talking: speaking } = live.current, asleep = m === 'sleepy'
      const k = (rate: number) => Math.min(1, dt * rate)
      tilt.x += (want.x - tilt.x) * k(7); tilt.y += ((asleep ? .5 : want.y) - tilt.y) * k(7)
      gaze.x += (want.x - gaze.x) * k(14); gaze.y += (want.y - gaze.y) * k(14)
      nod += (nodWant - nod) * k(8); pet = Math.max(0, pet - dt * .7); glow = Math.max(0, glow - dt * 1.6)
      happy += ((m === 'happy' ? 1 : 0) - happy) * k(3)
      squashV += (-squash * 120 - squashV * 9) * dt; squash += squashV * dt
      if (asleep) blink += (1 - blink) * k(6)
      else {
        if (blinkPhase < 0 && t > blinkAt) blinkPhase = 0
        if (blinkPhase >= 0) { blinkPhase += dt / .16; blink = blinkPhase < 1 ? blinkPhase : Math.max(0, 2 - blinkPhase); if (blinkPhase >= 2) { blinkPhase = -1; blink = 0; blinkAt = t + (Math.random() < .22 ? .18 : 1.8 + Math.random() * 3.5) } }
        else blink += (Math.min(.62, pet * .6) - blink) * k(10)
      }
      const speed = asleep ? .8 : m === 'rush' ? 3.2 : 1.7
      const breath = still ? 0 : Math.sin(t * speed) * (asleep ? 1.5 : 1) + (speaking ? Math.sin(t * 14) * .5 : 0)
      box.style.transform = `translateY(${Math.max(0, -squash) * -18}px) scale(${1 + Math.sin(t * speed) * .004})`
      if (!ready) return
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(U.t, t); gl.uniform1f(U.blink, blink); gl.uniform1f(U.squash, squash); gl.uniform1f(U.breath, breath)
      gl.uniform1f(U.glow, glow + (m === 'rush' ? .25 + .2 * Math.sin(t * 9) : 0)); gl.uniform1f(U.nod, nod + (speaking ? Math.sin(t * 11) * .18 : 0))
      gl.uniform1f(U.talk, speaking ? Math.max(0, Math.sin(t * 15) * .6 + Math.sin(t * 23) * .4) * .9 + .05 : 0); gl.uniform1f(U.happy, Math.min(1, happy + pet * .5))
      gl.uniform2f(U.tilt, tilt.x, tilt.y); gl.uniform2f(U.gaze, gaze.x, gaze.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      disposed = true; cancelAnimationFrame(raf); clearTimeout(idleTimer); observer.disconnect()
      box.removeEventListener('pointerdown', onDown); box.removeEventListener('pointermove', onMove); box.removeEventListener('pointerup', onUp); box.removeEventListener('pointercancel', onUp); box.removeEventListener('pointerleave', onLeave)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [])
  return <div ref={boxRef} className={`stone-monkey ${className}`} data-mood={mood}>
    <canvas ref={canvasRef} aria-hidden />
    {SHARDS.map((s, i) => <img key={s.src} src={BASE + s.src} alt="" aria-hidden className="stone-monkey-shard" style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, width: `${s.w * 100}%`, ['--d' as string]: `${2.6 + (i % 4) * .7}s`, ['--delay' as string]: `-${i * .45}s`, ['--dx' as string]: `${((i % 3) - 1) * 3}px`, ['--dy' as string]: `${-5 - (i % 4) * 2}px`, ['--r' as string]: `${(i % 2 ? 1 : -1) * (6 + (i % 3) * 4)}deg` }} />)}
    {mood === 'sleepy' && <span className="stone-monkey-zzz" aria-hidden>z</span>}
  </div>
}
