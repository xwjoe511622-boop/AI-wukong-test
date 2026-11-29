'use client'

import { useEffect, useRef } from 'react'

/**
 * 活的立绘：只用一张透明底的人物图，用程序让他呼吸、眨眼、头和眼神跟着手指转，
 * 披风、尾巴、头发各自飘，点一下会弹一下、亮一下，说话时嘴会动。
 * 每个人物一份「骨架」（RIG）：标出眼睛、嘴、头、胸口在图上的位置，以及哪几块会飘。
 * 位置都是 0–1 的比例（x 从左到右，y 从上到下）。
 */
export type Rig = {
  src: string
  /** 图的宽高 */
  size: [number, number]
  /** 眼睛：中心、半径、取眼皮颜色的脸颊位置 */
  eyes: { c: [number, number]; r: [number, number]; skin: [number, number] }[]
  /** 嘴：中心、半宽、倾斜角（弧度） */
  mouth: { c: [number, number]; w: number; angle: number }
  /** 头：中心、范围、转动的支点（脖子）、转动幅度（越威严的人物越小） */
  head: { c: [number, number]; r: number; pivot: [number, number]; turn: number }
  chest: { c: [number, number]; r: number }
  /** 会飘的部位：中心、范围、飘的方向和幅度、快慢、波纹疏密 */
  sway: { c: [number, number]; r: number; d: [number, number]; speed: number; wave: number }[]
  /** 点他时弹起的力度 */
  hop: number
}

export const RIGS: Record<string, Rig> = {
  wukong: {
    src: '/assets/living/wukong.webp', size: [1145, 1374],
    eyes: [
      { c: [.5153, .2606], r: [.0275, .0225], skin: [.5020, .3040] },
      { c: [.6227, .2985], r: [.0315, .0165], skin: [.6000, .3350] },
    ],
    mouth: { c: [.5290, .3315], w: .0190, angle: .26 },
    head: { c: [.540, .225], r: .165, pivot: [.535, .350], turn: .40 },
    chest: { c: [.470, .450], r: .200 },
    sway: [
      { c: [.215, .165], r: .120, d: [.010, .008], speed: 1.9, wave: 14 }, // 左上飘带
      { c: [.850, .365], r: .100, d: [.008, .009], speed: 2.3, wave: 16 }, // 右边飘带
      { c: [.900, .640], r: .130, d: [.010, .004], speed: 1.5, wave: 7 },  // 尾巴
      { c: [.610, .060], r: .085, d: [.006, .000], speed: 2.6, wave: 26 }, // 头顶的毛
      { c: [.160, .600], r: .110, d: [.008, .007], speed: 2.0, wave: 15 }, // 左下衣带
      { c: [.560, .830], r: .080, d: [.006, .004], speed: 2.2, wave: 18 }, // 下摆
    ],
    hop: 5,
  },
}

const MAX_SWAY = 6
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}'
const FS = `precision mediump float;varying vec2 v;uniform sampler2D tex;
uniform float t,blink,squash,breath,glow,nod,talk,AR,turn,headR,chestR,mouthW,mouthA;
uniform vec2 tilt,gaze,headC,pivot,chestC,mouthC,eyeC[2],eyeR[2],eyeS[2];uniform vec4 swayA[${MAX_SWAY}],swayB[${MAX_SWAY}];
float blob(vec2 p,vec2 c,float r){vec2 d=(p-c)*vec2(AR,1.);return exp(-dot(d,d)/(r*r));}
vec2 rot(vec2 p,vec2 c,float a){vec2 d=(p-c)*vec2(AR,1.);float s=sin(a),k=cos(a);d=vec2(d.x*k-d.y*s,d.x*s+d.y*k);return c+d/vec2(AR,1.);}
vec2 look(vec2 p,vec2 c,vec2 r){vec2 e=(p-c)/r;float d=dot(e,e);float m=max(0.,1.-d);return p-gaze*r*.26*m*m;}
vec4 eye(vec4 col,vec2 p,vec2 c,vec2 r,vec2 sk){vec2 e=(p-c)/r;float d=length(e);if(d>1.2||blink<.01)return col;
 float lid=mix(-1.2,.42,blink)+(1.-e.x*e.x)*.22*blink;
 float inside=smoothstep(1.02,.90,d);float cover=smoothstep(lid+.07,lid-.07,e.y)*inside;
 vec4 ck=(texture2D(tex,sk)+texture2D(tex,sk+vec2(.006,0.))+texture2D(tex,sk+vec2(-.006,.003))+texture2D(tex,sk+vec2(0.,.006)))*.25;vec3 skin=ck.rgb/max(ck.a,.001)*mix(.80,1.02,smoothstep(-1.1,.7,e.y));skin*=1.-.16*d*d;
 float lash=smoothstep(.16+.14*blink,.02,abs(e.y-lid))*inside*step(.05,blink);float under=smoothstep(lid,lid+.5,e.y)*inside*smoothstep(.75,1.,blink);col.rgb=mix(col.rgb,ck.rgb,under);
 col.rgb=mix(col.rgb,skin*col.a,cover);col.rgb=mix(col.rgb,vec3(.20,.09,.05)*col.a,lash*.85);return col;}
void main(){vec2 p=v;
 float s=squash;p.y=.98-(.98-p.y)/(1.-s*.07);p.x=.5+(p.x-.5)/(1.+s*.05);
 float chest=blob(p,chestC,chestR);p.y+=breath*.005*chest;
 float head=blob(p,headC,headR);
 p=rot(p,pivot,-(tilt.x*.16+nod*.10)*turn*head);
 p-=vec2(tilt.x*.030,tilt.y*.022)*turn*head;p-=vec2(tilt.x*.006,tilt.y*.004)*(1.-head);
 for(int i=0;i<${MAX_SWAY};i++){vec4 A=swayA[i],B=swayB[i];if(A.z>0.){float w=blob(p,A.xy,A.z);p-=B.xy*sin(t*B.z+A.w+(p.x+p.y)*B.w)*w;}}
 vec2 mo=(p-mouthC)*vec2(AR,1.);float ca=cos(mouthA),sa=sin(mouthA);mo=vec2(mo.x*ca+mo.y*sa,-mo.x*sa+mo.y*ca);
 p.y-=talk*.004*smoothstep(0.,.03,mo.y)*blob(p,mouthC+vec2(0.,.03),.06);
 vec2 q=look(look(p,eyeC[0],eyeR[0]),eyeC[1],eyeR[1]);
 vec4 col=texture2D(tex,q);if(p.x<0.||p.x>1.||p.y<0.||p.y>1.)col=vec4(0.);
 vec2 me=mo/vec2(mouthW,.0020+.0050*talk);me.y+=me.x*me.x*.7;float mouth=smoothstep(1.,.5,length(me))*smoothstep(.06,.3,talk);
 col.rgb=mix(col.rgb,vec3(.30,.08,.07)*col.a,mouth*.92);
 col=eye(col,p,eyeC[0],eyeR[0],eyeS[0]);col=eye(col,p,eyeC[1],eyeR[1],eyeS[1]);
 float lum=dot(col.rgb,vec3(.3,.5,.2));col.rgb+=col.rgb*pow(lum,3.)*(.14+.12*sin(t*2.2)+glow*.9);
 gl_FragColor=col;}`

export function LivingCharacter({ rig, talking = false, onPoke, onReady, className = '' }: { rig: Rig; talking?: boolean; onPoke?: () => void; onReady?: () => void; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const live = useRef({ talking, onPoke, onReady })
  live.current = { talking, onPoke, onReady }
  useEffect(() => {
    const box = boxRef.current, canvas = canvasRef.current
    if (!box || !canvas) return
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true })
    if (!gl) return
    const compile = (type: number, source: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, source); gl.compileShader(s); return s }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const attr = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(attr); gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0)
    const u = (name: string) => gl.getUniformLocation(program, name)
    // 骨架只设一次
    gl.uniform1f(u('AR'), rig.size[0] / rig.size[1]); gl.uniform1f(u('turn'), rig.head.turn); gl.uniform1f(u('headR'), rig.head.r); gl.uniform1f(u('chestR'), rig.chest.r)
    gl.uniform2f(u('headC'), ...rig.head.c); gl.uniform2f(u('pivot'), ...rig.head.pivot); gl.uniform2f(u('chestC'), ...rig.chest.c)
    gl.uniform2f(u('mouthC'), ...rig.mouth.c); gl.uniform1f(u('mouthW'), rig.mouth.w); gl.uniform1f(u('mouthA'), rig.mouth.angle)
    rig.eyes.slice(0, 2).forEach((e, i) => { gl.uniform2f(u(`eyeC[${i}]`), ...e.c); gl.uniform2f(u(`eyeR[${i}]`), ...e.r); gl.uniform2f(u(`eyeS[${i}]`), ...e.skin) })
    for (let i = 0; i < MAX_SWAY; i++) { const s = rig.sway[i]; gl.uniform4f(u(`swayA[${i}]`), s?.c[0] ?? 0, s?.c[1] ?? 0, s?.r ?? 0, i * 1.7); gl.uniform4f(u(`swayB[${i}]`), s?.d[0] ?? 0, s?.d[1] ?? 0, s?.speed ?? 0, s?.wave ?? 0) }
    const U = { t: u('t'), blink: u('blink'), squash: u('squash'), breath: u('breath'), glow: u('glow'), nod: u('nod'), talk: u('talk'), tilt: u('tilt'), gaze: u('gaze') }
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
    image.src = rig.src
    const fit = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); canvas.width = Math.max(2, Math.round(r.width * d)); canvas.height = Math.max(2, Math.round(r.height * d)); gl.viewport(0, 0, canvas.width, canvas.height) }
    fit()
    const observer = new ResizeObserver(fit); observer.observe(canvas)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // 不在屏幕里就不画，省电
    let visible = true
    const watcher = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? true }); watcher.observe(box)

    const tilt = { x: 0, y: 0 }, want = { x: 0, y: 0 }, gaze = { x: 0, y: 0 }
    let blink = 0, blinkAt = 1.8, blinkPhase = -1, squash = 0, squashV = 0, glow = 0, nod = 0, nodWant = 0, shown = false
    let down: { x: number; y: number } | null = null, moved = false
    const look = (e: PointerEvent) => { const r = box.getBoundingClientRect(); want.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - rig.head.c[0]) * 2.2)); want.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - rig.head.c[1]) * 2.2)) }
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; moved = false; look(e) }
    const onMove = (e: PointerEvent) => { if (!down && e.pointerType !== 'mouse') return; look(e); if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) moved = true }
    const onUp = (e: PointerEvent) => { if (!down) return; const tapped = !moved; down = null; if (e.pointerType !== 'mouse') { want.x = 0; want.y = 0 } if (tapped) { squashV -= rig.hop; glow = .8; try { navigator.vibrate?.(15) } catch {} live.current.onPoke?.() } }
    const onLeave = () => { want.x = 0; want.y = 0 }
    box.addEventListener('pointerdown', onDown); box.addEventListener('pointermove', onMove); box.addEventListener('pointerup', onUp); box.addEventListener('pointercancel', onUp); box.addEventListener('pointerleave', onLeave)
    // 自己会动：看看别处、微微点头
    let idleTimer: ReturnType<typeof setTimeout>
    const idle = () => {
      if (!down && !still && visible) {
        const n = Math.random()
        if (n < .45) { want.x = (Math.random() < .5 ? -1 : 1) * (.4 + Math.random() * .6); want.y = (Math.random() - .5) * .6; setTimeout(() => { if (!down) { want.x = 0; want.y = 0 } }, 1500) }
        else if (n < .75) { nodWant = (Math.random() < .5 ? -1 : 1) * .9; setTimeout(() => { nodWant = 0 }, 1000) }
      }
      idleTimer = setTimeout(idle, 3000 + Math.random() * 3800)
    }
    idleTimer = setTimeout(idle, 3200)
    const t0 = performance.now()
    let last = t0, raf = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden || !visible) { last = now; return }
      const dt = Math.min(.05, (now - last) / 1000); last = now
      const t = still ? 0 : (now - t0) / 1000, speaking = live.current.talking
      const k = (rate: number) => Math.min(1, dt * rate)
      tilt.x += (want.x - tilt.x) * k(6); tilt.y += (want.y - tilt.y) * k(6)
      gaze.x += (want.x - gaze.x) * k(14); gaze.y += (want.y - gaze.y) * k(14)
      nod += (nodWant - nod) * k(7); glow = Math.max(0, glow - dt * 1.6)
      squashV += (-squash * 120 - squashV * 9) * dt; squash += squashV * dt
      if (!still) {
        if (blinkPhase < 0 && t > blinkAt) blinkPhase = 0
        if (blinkPhase >= 0) { blinkPhase += dt / .16; blink = blinkPhase < 1 ? blinkPhase : Math.max(0, 2 - blinkPhase); if (blinkPhase >= 2) { blinkPhase = -1; blink = 0; blinkAt = t + (Math.random() < .2 ? .2 : 2.2 + Math.random() * 3.8) } }
      }
      box.style.transform = `translateY(${Math.max(0, -squash) * -14}px)`
      if (!ready) return
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(U.t, t); gl.uniform1f(U.blink, blink); gl.uniform1f(U.squash, squash); gl.uniform1f(U.breath, still ? 0 : Math.sin(t * 1.5) + (speaking ? Math.sin(t * 14) * .4 : 0))
      gl.uniform1f(U.glow, glow); gl.uniform1f(U.nod, nod + (speaking ? Math.sin(t * 11) * .18 : 0))
      gl.uniform1f(U.talk, speaking ? Math.max(0, Math.sin(t * 15) * .6 + Math.sin(t * 23) * .4) * .9 + .05 : 0)
      gl.uniform2f(U.tilt, tilt.x, tilt.y); gl.uniform2f(U.gaze, gaze.x, gaze.y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (!shown) { shown = true; live.current.onReady?.() }
    }
    raf = requestAnimationFrame(frame)
    return () => {
      disposed = true; cancelAnimationFrame(raf); clearTimeout(idleTimer); observer.disconnect(); watcher.disconnect()
      box.removeEventListener('pointerdown', onDown); box.removeEventListener('pointermove', onMove); box.removeEventListener('pointerup', onUp); box.removeEventListener('pointercancel', onUp); box.removeEventListener('pointerleave', onLeave)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }, [rig])
  return <div ref={boxRef} className={`living-character ${className}`} style={{ aspectRatio: `${rig.size[0]} / ${rig.size[1]}` }}><canvas ref={canvasRef} aria-hidden /></div>
}
