/* The look of mode: welcome, one block of lines per theme. The sky's and the ground's colours come from welcome-scene.ts.
   Only transform and opacity move, so an old wall tablet can keep up. Rain and snow are drawn in welcome-fall.ts. */
import { css } from 'lit';

export const welcomeCss = css`
:host{display:block;container:w/inline-size;min-width:0}
/* stacked: the rules for wide cards look for this name, so without it they rest */
:host([stacked]){container-name:none}
.vk{--pad:22px;--r:var(--rad,var(--curio-radius,24px));--f:var(--curio-font,Inter,'SF Pro Display','Segoe UI Variable','Segoe UI',Roboto,system-ui,sans-serif);--nf:var(--f);--nw:200;position:relative;isolation:isolate;overflow:hidden;border-radius:var(--r);color:var(--t);font-family:var(--f);font-size:15.5px;line-height:1.45;border:1px solid var(--line);padding-bottom:var(--curio-tag,0px);background:var(--bg,var(--s0));box-shadow:var(--sh,0 0 #0000),var(--hl,0 0 #0000);text-align:left}
.vk *{box-sizing:border-box;min-width:0}
.vk svg{display:block}
/* no height of a text line, see base.ts */
.vk :is(ha-icon,ha-state-icon){line-height:0}
.vk ha-icon{--mdc-icon-size:1.25em;display:inline-flex;width:1.25em;height:1.25em;flex:none}
.vk :focus-visible{outline:2px solid var(--a);outline-offset:3px;border-radius:6px}
/* the whole sky is one button, so its ring goes round the whole card. Round the drawing alone the card's edge would cut it */
.vk :is(.sun,.bar.rich):focus-visible{outline:none}
.vk:has(:is(.sun,.bar.rich):focus-visible)::after{content:'';position:absolute;inset:0;z-index:9;pointer-events:none;border:2px solid var(--a);border-radius:calc(var(--r) - 1px)}
.go{cursor:pointer}
.vk button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
.sky,.sky>*{position:absolute;inset:0;pointer-events:none}.sky{z-index:-1}
.air{background:radial-gradient(ellipse 150% 130% at var(--sx) var(--sy),var(--s2) 0,var(--s1) 32%,var(--s0) 78%)}
.stars circle{fill:var(--star,#fff)}.stars .tw{animation:tw calc(4s*var(--mv,1)) ease-in-out infinite;animation-delay:var(--dl)}
@keyframes tw{50%{opacity:.25}}
/* the weather lies in front of the ground, the sun and the house, but behind every word. So the sun's drawing goes back too, and the presses go through to it */
.front{position:absolute;z-index:-1;pointer-events:none;overflow:hidden}.front>*{position:absolute;left:0}.falls .sun{z-index:-1}.falls .bd{pointer-events:none}.falls .bd>*{pointer-events:auto}
.sun>.front{z-index:auto}.fall{top:0;width:100%;height:100%}.instrument .front{border-radius:50%/100% 100% 0 0}
/* the needle reaches into the window, so its tip is there in front of the weather too */
.ndl{left:calc(50% - .5%)!important;top:-1.6%;width:1%;height:12.7%;border-radius:9px;background:#ff6a3d;transform-origin:50% 825%}
/* two layers of clouds pass each other. Each is one picture wider than the card, so it can move that far and start over unseen */
.cd,.fg{--tw:1500px;--go:150s;width:calc(100% + var(--tw));background:var(--c1) 0 0/var(--tw) 100% repeat-x;animation:drift calc(var(--go)*var(--mv,1)) linear infinite;animation-delay:var(--dl)}
.cd{top:0;height:min(66%,var(--fl)*.86);opacity:.8}.cd.b{--tw:1080px;--go:84s;background-image:var(--c2);height:min(50%,var(--fl)*.62);opacity:.6}.fast .cd{--go:42s}.fast .cd.b{--go:24s}
.cv3 .cd{opacity:.92}.cv3 .cd.b{opacity:.75}.instrument .front :is(.cd,.fg){--tw:560px}.instrument .front .cd.b{--tw:420px}
@keyframes drift{to{transform:translateX(calc(var(--tw)*-1))}}.east :is(.cd,.fg){animation-direction:reverse}
/* under a full cover the light is lower */
.dim{inset:0 0 auto;height:var(--fl);opacity:0;background:linear-gradient(var(--be),color-mix(in srgb,var(--be) 45%,transparent) 60%,color-mix(in srgb,var(--be) 20%,transparent))}.cv3 .dim{opacity:.62}.cv2 .dim{opacity:.22}.lt .cv3 .dim{opacity:.42}
.fg{--tw:1700px;--go:120s;background-image:var(--fg);top:calc(var(--fl)*.5);height:calc(var(--fl)*.62);opacity:calc(var(--mi)*.62)}.fg.b{--tw:1200px;--go:74s;top:calc(var(--fl)*.72);height:calc(var(--fl)*.36);opacity:calc(var(--mi)*.75)}
.front .glow{top:calc(var(--fl)*-.25);width:min(70cqw,560px);height:var(--fl);margin-left:max(-35cqw,-280px);opacity:0;background:radial-gradient(closest-side,#eef2ff,#cdd8ff80 45%,transparent)}
.lay{fill:#eaf1fb;opacity:.88}.lay.ln{fill:none;stroke:#eaf1fb;stroke-width:1.6;opacity:.5}

.bd{display:flex;flex-direction:column;gap:calc(14px*var(--dk,1));padding:var(--pad)}
.txt{display:contents}
.clk{display:flex;flex-direction:column;gap:2px}
.tm{position:relative;font-family:var(--nf);font-weight:var(--nw);font-size:calc(88px*var(--k,1));line-height:.95;letter-spacing:-.045em;font-variant-numeric:tabular-nums;width:max-content;margin-left:-4px}
.tm b{font-weight:inherit}.tm small{font-size:.24em;letter-spacing:.02em;margin-left:.35em;font-weight:500;vertical-align:.1em}
.dt{color:var(--m);font-size:calc(15px*(.5 + .5*var(--k,1)));margin-top:6px}
.dt::first-letter{text-transform:uppercase}
.hi{font-size:calc(25px*var(--k,1));font-weight:500;line-height:1.15;letter-spacing:-.015em}
.sen{font-size:calc(15.5px*var(--k,1));max-width:44ch;color:color-mix(in srgb,var(--t) 78%,transparent);text-wrap:pretty}.sen b{font-weight:600;color:var(--t)}
.hi+.sen{margin-top:-8px}
.al{display:flex;align-items:center;gap:12px;padding:10px 8px 10px 12px;border-radius:var(--ri,16px);background:var(--vb,color-mix(in srgb,var(--w) 20%,transparent));border:1px solid color-mix(in srgb,var(--w) 45%,transparent);width:100%;max-width:520px}
.al .ai{display:grid;place-items:center;width:34px;height:34px;border-radius:11px;background:var(--w);color:#1a0f04;flex:none;font-size:16px}
.al p{margin:0;flex:1;max-width:none;color:var(--t);line-height:1.3;font-weight:600;font-size:calc(15px*var(--k,1))}.al p small{display:block;font-weight:400;font-size:calc(13px*var(--k,1));color:color-mix(in srgb,var(--t) 75%,transparent)}
.al .n{flex:none;min-width:34px;height:30px;padding:0 9px;border-radius:99px;background:color-mix(in srgb,var(--t) 13%,transparent);font-weight:600;font-size:13px}
.al .x{width:36px;height:36px;display:grid;place-items:center;color:var(--m);border-radius:10px;flex:none}
.wx,.ppl{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;font-size:calc(14px*var(--k,1));color:var(--m)}
.wx b{color:var(--t);font-weight:500;font-size:calc(20px*var(--k,1));font-family:var(--nf)}.wx ha-icon{font-size:calc(21px*var(--k,1));color:var(--a)}.wx{gap:4px 9px}
.p{display:flex;align-items:center;gap:8px;line-height:1.2}.p i{overflow:hidden;font-style:normal;display:grid;place-items:center;width:calc(30px*var(--k,1));height:calc(30px*var(--k,1));border-radius:var(--pr,50%);font-size:calc(13px*var(--k,1));font-weight:600;background:color-mix(in srgb,var(--t) 14%,transparent);color:var(--t);box-shadow:0 0 0 2px var(--ok)}
.p i ha-icon{font-size:calc(14.5px*var(--k,1))}.p i img{width:100%;height:100%;object-fit:cover}.p.out i{box-shadow:none;opacity:.6}.p b{display:block;font-weight:500;color:var(--t)}.p small{font-size:calc(12.5px*var(--k,1))}
.sun{position:relative;margin:4px calc(var(--pad)*-1) 0}
.sun svg{width:100%;height:auto;overflow:visible}
.sun:not(.last){clip-path:inset(-900px -3000px 0)}
.sun.last{margin-bottom:calc(var(--pad)*-1)}
.sun text{font:500 11.5px var(--f);fill:var(--gt)}
.arc{fill:none;stroke:color-mix(in srgb,var(--t) 26%,transparent);stroke-width:1.5}.arc.done{stroke:var(--a);stroke-width:2.5;stroke-linecap:round}
.hill{fill:var(--hill)}.grd{fill:var(--grd)}.wall{fill:var(--wall)}.roof{fill:var(--roof)}.win{fill:color-mix(in srgb,var(--grd) 60%,#000)}.win.on{fill:var(--win)}
.rise{display:none}
.mk circle{fill:var(--c);stroke:var(--s1);stroke-width:1.4}.mk .rg{fill:none;stroke:var(--c);stroke-width:1.3;opacity:.8;transform-box:fill-box;transform-origin:center;animation:mkp 3.2s ease-out infinite}.mk.done{opacity:.5}
@keyframes mkp{0%{transform:scale(.5);opacity:.9}70%,to{transform:scale(1.5);opacity:0}}@media (prefers-reduced-motion:reduce){.mk .rg{animation:none}}
/* the journey: the card itself travels through the day */
.vk.trv{min-height:var(--trh)}.vk.trv .bd{min-height:var(--trh);box-sizing:border-box}.vk.trv.trv .bd.bd{padding-bottom:0}.vk.trv .txt.story{display:flex;flex-direction:column;flex:1 1 auto;align-self:stretch;justify-content:flex-start;gap:4px;min-height:9.5em}
.story .whn{display:flex;align-items:baseline;gap:12px;color:var(--c);transition:color .6s;font-size:15px;font-weight:500}.story .whn b{font:var(--nw,200) 46px/1 var(--nf);letter-spacing:-.02em;color:var(--t);font-variant-numeric:tabular-nums}
.story p{margin:6px 0 0;font-size:23px;line-height:1.32;font-weight:300;color:var(--t);max-width:24em;text-wrap:balance}.story p em{font-style:normal;font-weight:500;color:var(--c)}.story p span{display:inline-block;opacity:0;animation:wd .7s ease-out forwards;animation-delay:calc(var(--i)*55ms)}
.says{display:grid}.says>p{grid-area:1/1;min-width:0}.story .says .gh{visibility:hidden}.story .says .gh span{animation:none}
.vk:is(.trv,.jr) .story{text-align:left}
@keyframes wd{from{opacity:0;transform:translateY(9px);filter:blur(5px)}to{opacity:1;transform:none;filter:none}}
.story .x{all:unset;position:absolute;right:8px;top:8px;width:44px;height:44px;display:grid;place-items:center;color:var(--m);cursor:pointer;border-radius:50%;z-index:3}.story .x:focus-visible,.stop:focus-visible{outline:2px solid var(--a);outline-offset:1px}
.vk .scrub{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:0;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}
.scrub .ln{grid-column:1/-1;position:relative;height:4px;border-radius:9px;margin:11px 0 11px;background:linear-gradient(90deg in oklab,var(--ln));opacity:.95}.scrub .ln u{position:absolute;top:50%;left:var(--at);width:18px;height:18px;margin:-9px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px color-mix(in srgb,var(--c) 55%,transparent),0 0 22px 5px var(--c)}
.stop{all:unset;cursor:pointer;text-align:center;font-size:12px;line-height:1.3;padding:5px 1px 4px;border-radius:9px;color:var(--gt);opacity:.72;transition:opacity .4s;overflow:hidden}.stop.on{opacity:1}.stop time{display:block;font:500 13.5px var(--nf);font-variant-numeric:tabular-nums}.stop span{display:block;overflow:hidden;text-overflow:ellipsis}
@media (prefers-reduced-motion:reduce){.story p span{animation:none;opacity:1}}
@container w (max-width:480px){.stop{overflow:visible}.stop span{font-size:11.5px;white-space:nowrap;overflow:visible;opacity:0;margin-inline:-20px;transition:opacity .4s}.stop.on span{opacity:1}}
/* above the sun the words follow the card's own middle, beside it they stand in line with the clock */
@container w (max-width:619px){.trv.ta-center .story{text-align:center!important}.trv.ta-center .whn{justify-content:center}.trv.ta-center .says{justify-items:center}}:host([stacked]) .trv.ta-center .story{text-align:center!important}:host([stacked]) .trv.ta-center .whn{justify-content:center}:host([stacked]) .trv.ta-center .says{justify-items:center}
/* on the narrowest phones there is no room in the middle beside the button that closes it */
@container (max-width:339px){.vk.trv.ta-center.ta-center .story{text-align:left!important}.vk.trv.ta-center.ta-center .whn{justify-content:flex-start}.vk.trv.ta-center.ta-center .says{justify-items:start}:host([stacked]) .vk.trv.ta-center .story{text-align:left!important}:host([stacked]) .vk.trv.ta-center .whn{justify-content:flex-start}:host([stacked]) .vk.trv.ta-center .says{justify-items:start}}
@container w (min-width:620px){.vk.trv .bd.bd{display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1.08fr) minmax(0,1fr);gap:0}.vk.trv .txt.story{grid-area:1/1;min-height:0}.vk.trv.grb .sun.sun.last{grid-area:1/2;align-self:end!important;width:auto;margin:0 calc(var(--pad)*-1) -20px 0!important}.vk.trv .gr.scrub.scrub{grid-area:2/1/3/3;width:auto;right:auto;left:auto;position:relative;margin:0 calc(var(--pad)*-1);padding:12px var(--pad) 10px;align-self:end}.vk.trv .gr.scrub::before{display:block}
  .story p{font-size:22px;text-wrap:pretty}.story .whn b{font-size:50px}.vk.trv.instrument .sun.sun.last{max-width:270px;justify-self:end;margin:0 0 6px!important}}
@container w (min-width:1100px){.vk.trv .bd.bd{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}.story p{font-size:29px}.story .whn b{font-size:62px}}
:is(.lt,.none.thermal.halt).trv{--c1:color-mix(in srgb,var(--c) 45%,var(--t))}:is(.lt,.none.thermal.halt) .story :is(.whn,em){color:var(--c1)}
.vk .stop.stop{color:var(--gt)}.vk.instrument .stop.stop{color:var(--t)}.lt .ray{stroke:#d9822b}
.still .story p span{opacity:1}
/* what the day does while the card is there */
.instrument .met,.instrument .fly,.instrument .mist{display:none}
.fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;animation:fin 1.2s ease-out}@keyframes fin{from{opacity:0}}
.met{position:absolute;width:130px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#fff);transform:rotate(24deg) translateX(-160px);opacity:0;animation:met 1.15s ease-out var(--d) both;filter:drop-shadow(0 0 5px #cfe0ff)}@keyframes met{0%{opacity:0;transform:rotate(24deg) translateX(-160px)}15%{opacity:1}to{opacity:0;transform:rotate(24deg) translateX(46cqw)}}
.fly{position:absolute;left:0;top:var(--y);animation:fly 6.5s linear var(--d) both}.fly svg{display:block;width:var(--w);height:auto;overflow:visible;fill:none;stroke:var(--t);stroke-width:1.7;stroke-linecap:round;opacity:.8}.fly path{animation:flap .5s ease-in-out infinite alternate;transform-origin:50% 60%}@keyframes fly{from{transform:translate(-30px,34px)}to{transform:translate(104cqw,-46px)}}@keyframes flap{from{transform:scaleY(1.15)}to{transform:scaleY(.15)}}
.mist{position:absolute;left:-20%;width:140%;height:46px;bottom:var(--y);border-radius:50%;background:radial-gradient(closest-side,#f0e6ff70,transparent);animation:mist 7s ease-in-out var(--d) infinite alternate}@keyframes mist{from{transform:translateX(-7%)}to{transform:translateX(9%)}}
.wash{position:absolute;inset:0;background:radial-gradient(90% 120% at var(--sx) var(--sy),color-mix(in srgb,var(--c) 62%,transparent),transparent 72%);animation:wash 3.6s ease-in-out both}@keyframes wash{0%{opacity:0}55%{opacity:.95}to{opacity:.6}}
.ray{stroke:#ffe9a8;stroke-width:1.6;stroke-linecap:round;transform-box:view-box;animation:spin 26s linear infinite}.ray path{animation:ray 1.7s ease-in-out infinite alternate}@keyframes ray{from{opacity:.25}to{opacity:.9}}@keyframes spin{to{transform:rotate(360deg)}}
.smk circle{fill:var(--t);opacity:0;animation:smk 4s ease-out var(--d) infinite}@keyframes smk{0%{opacity:0;transform:translate(0,0) scale(.4)}20%{opacity:.34}to{opacity:0;transform:translate(16px,-40px) scale(2.3)}}.smk circle{transform-box:fill-box;transform-origin:center}
@media (prefers-reduced-motion:reduce){.fx,.ray,.smk{display:none}}
.disc{fill:var(--sun)}.moon{fill:var(--moon)}

/* buttons of your own */
.bts{display:flex;flex-wrap:wrap;gap:8px;align-items:stretch}
.vk .bt{display:inline-flex;align-items:center;justify-content:center;gap:9px;min-height:calc(42px*var(--k,1));max-width:100%;padding:6px 15px 6px 12px;border-radius:var(--ri,16px);font-size:calc(14px*var(--k,1));font-weight:500;line-height:1.2;color:var(--t);text-align:left;background:color-mix(in srgb,var(--t) 10%,transparent);border:1px solid color-mix(in srgb,var(--t) 15%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .2s,border-color .2s,transform .12s}
.bt ha-icon,.bt ha-state-icon{--mdc-icon-size:calc(20px*var(--k,1));width:calc(20px*var(--k,1));height:calc(20px*var(--k,1));font-size:calc(16px*var(--k,1));display:inline-flex;flex:none;color:var(--bt,var(--m))}
.bt span{overflow:hidden;text-overflow:ellipsis}.bt small{display:block;font-weight:400;font-size:calc(12px*var(--k,1));color:var(--m)}
.vk .bt.on{background:color-mix(in srgb,var(--bt,var(--a)) 24%,transparent);border-color:color-mix(in srgb,var(--bt,var(--a)) 55%,transparent)}.bt.on ha-icon,.bt.on ha-state-icon{color:var(--bt,var(--a))}
.vk .bt.armed{background:color-mix(in srgb,var(--w) 30%,transparent);border-color:var(--w)}.vk .bt:disabled{opacity:.45;cursor:default}.vk .bt.inert{cursor:default}.bt:not(.inert):active{transform:scale(.97)}
@media (hover:hover){.vk .bt:not(.inert,:disabled):hover{border-color:color-mix(in srgb,var(--bt,var(--a)) 60%,transparent)}}
:is(.lk-icon,.lk-pill) .bt.b-icon{padding:0;width:calc(46px*var(--k,1));height:calc(46px*var(--k,1))}
.lk-pill .bt.b-text{padding:6px 15px}.lk-tile .bt{flex-direction:column;gap:6px;text-align:center;min-width:calc(84px*var(--k,1));max-width:calc(140px*var(--k,1));padding:11px 10px 10px}.lk-tile .bt span{max-width:100%}
.lk-tile .bt :is(ha-icon,ha-state-icon){--mdc-icon-size:calc(24px*var(--k,1));width:calc(24px*var(--k,1));height:calc(24px*var(--k,1));font-size:calc(19px*var(--k,1))}
.fill{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(calc(96px*var(--k,1)),100%),1fr))}.fill.lk-tile{grid-template-columns:repeat(auto-fit,minmax(calc(84px*var(--k,1)),1fr))}.fill.lk-icon{grid-template-columns:repeat(auto-fit,minmax(calc(46px*var(--k,1)),1fr))}.vk .fill .bt{width:auto;max-width:none;padding-left:8px;padding-right:9px}
.instrument .bt:not(.on,.armed){background:linear-gradient(180deg,#3a3b40,#26272b);border-color:#0d0d0e;box-shadow:inset 0 1px 0 #ffffff1f}.instrument.lt .bt:not(.on,.armed){background:linear-gradient(180deg,#fff,#e4e2dc);border-color:#b9b7af}
/* buttons with places of their own: three lanes, and a lane goes on to the next line when there is no room for it */
.vk .bts.lanes{width:100%;box-sizing:border-box}.gr.bts.lanes{width:auto}.bg{display:flex;flex-wrap:wrap;gap:8px;flex:1 1 0;min-width:fit-content}.bg:empty{min-width:0}.g-center{flex:0 1 auto;justify-content:center}.g-right{justify-content:flex-end}
/* no room for the lanes: every button gets the same room, in order */
.vk .bts.lanes.even{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px}.even>.bg,.meas>.bg{display:contents}.vk .bts.even .bt.bt{width:auto;max-width:none;padding-inline:6px}.vk .bts.meas{flex-wrap:nowrap}.vk .bts.meas .bt.bt{flex:none;max-width:none;white-space:nowrap}
/* without a choice of their own the buttons follow the text */
.vk .bts.al-left{justify-content:flex-start}.vk .bts.al-center{justify-content:center}.vk .bts.al-right{justify-content:flex-end}
/* on the ground: along the bottom of the card, in the colour of the ground. On a phone it goes on below the sun's times */
.gr{position:relative;margin:0 calc(var(--pad)*-1);padding:12px var(--pad) 14px}.vk:not(.none,.instrument) .gr{--t:var(--gt);--m:color-mix(in srgb,var(--gt) 80%,transparent)}
.gr::before{content:'';position:absolute;inset:0 0 calc(var(--curio-tag,0px)*-1);background:var(--grd);opacity:var(--op,1);z-index:-1}.none .gr::before{display:none}
.instrument .gr::before{background:#00000038;border-top:1px solid #00000070;box-shadow:0 1px 0 #ffffff12 inset}.instrument.lt .gr::before{background:#0000000d;border-color:#00000024}
.gr .bt{-webkit-backdrop-filter:none;backdrop-filter:none}.vk:not(.instrument) .gr .bt:not(.on,.armed){background:color-mix(in srgb,var(--t) 9%,transparent)}
.grb .bd{padding-bottom:0}.vk.vk.thin{--gt:var(--t)}
@container w (max-width:619px){.grb .sun.last{margin-bottom:0;clip-path:inset(-900px -3000px 0)}.grb .sun.last~.gr,.sunny:not(.flip,.mid) .gr{margin-top:calc(-14px*var(--dk,1) - 1px);padding-top:3px}}
:host([stacked]) .grb .sun.last{margin-bottom:0;clip-path:inset(-900px -3000px 0)}:host([stacked]) .sunny:not(.flip,.mid) .gr{margin-top:calc(-14px*var(--dk,1) - 1px);padding-top:3px}
@container w (min-width:620px){
 .grb:not(.small) .bd{padding-bottom:calc(var(--gb,64px) + 12px)}
 .gr{position:absolute;left:0;right:0;bottom:var(--curio-tag,0px);margin:0;padding:10px var(--pad) 12px}
 .sunny .gr{right:auto;width:calc(62cqw - var(--pad));padding-right:0;padding-top:4px}.sunny .gr::before{display:none}.sunny.flip .gr{right:0;left:auto;padding:4px var(--pad) 12px 0}
 .grb:not(.instrument) .sun{--gh:2.35cqw;margin-bottom:max(var(--gb,58px)*-1 - 12px,var(--gh)*-1 - 12px)!important}
}
@container w (min-width:620px) and (max-width:899px){.sunny .gr,.sunny.flip .gr{width:auto;left:0;right:0;padding:0 var(--pad) 12px}.grb.sunny .sun.sun{margin-bottom:-12px!important}}
@container w (min-width:620px){.sunny.mid .gr{width:auto;right:0;padding:0 var(--pad) 12px}.grb.sunny.mid .sun.sun{margin-bottom:-12px!important}}
/* on the light themes' dark ground a button that is on is lit up white */
:is(.glass,.aurora).lt:not(.none,.thin) .gr .bt.on{--t:#1f1c19;--m:#5d564f;color:#1f1c19;background:#fffffff0;border-color:#fff}
@container w (min-width:1300px){.has-b{display:grid!important;grid-template-columns:minmax(300px,1fr) minmax(0,auto);column-gap:28px;align-items:center;row-gap:calc(13px*var(--dk,1))}.has-b>*{grid-column:1}.has-b>.bts{grid-column:2;grid-row:1/span var(--rows);max-width:430px}.has-b>.bts.fill{width:min(24cqw,360px)}.has-b~.sun,.bd:has(.has-b)>.sun{flex-basis:30%}}
@container w (min-width:620px){
 .sun:not(.last){clip-path:none}
 .bd{flex-direction:row;align-items:center;gap:clamp(22px,3.4cqw,44px);min-height:calc(236px*var(--dk,1));padding:calc(26px*var(--dk,1)) var(--pad) 44px;--pad:30px}
 .small .bd{padding:calc(16px*var(--dk,1)) 22px calc(20px*var(--dk,1))}
 .clk{flex:none}.tm{font-size:calc(clamp(76px,10.4cqw,118px)*var(--k,1))}
 .txt{display:flex;flex-direction:column;gap:calc(13px*var(--dk,1));flex:1 1 300px;order:var(--to)}
 .hi{font-size:calc(clamp(23px,2.7cqw,31px)*var(--k,1))}
 .sun{flex:0 1 36%;align-self:flex-end;margin:0 calc(var(--pad)*-1) -44px 0!important;z-index:-1}
 .sun.first{margin:0 0 -44px calc(var(--pad)*-1)!important}
}
/* between a tablet and a wide screen the drawing is small, so its text is drawn bigger */
@container w (min-width:900px) and (max-width:1100px){.vk:not(.instrument) .sun text{font-size:14px}}
@container w (min-width:620px) and (max-width:899px){.bd{flex-wrap:wrap;gap:16px 30px}.txt{flex:1 1 300px}.sun,.sun.first{flex:1 1 100%;margin:-26px calc(var(--pad)*-1) -44px 40%!important}}

/* compact: one quiet row, and the sun follows the bottom edge */
.small .bd{min-height:0;flex-direction:row;flex-wrap:wrap;align-items:center;gap:6px 16px;padding:calc(16px*var(--dk,1)) 20px calc(20px*var(--dk,1))}
.small .tm{font-size:calc(46px*var(--k,1));margin:0}.small .dt{display:none}.small .txt{display:flex;flex-direction:column;gap:3px;flex:1 1 180px;order:var(--to)}
.small .hi{font-size:calc(18px*var(--k,1))}.small .sen{margin:0;font-size:calc(14px*var(--k,1));max-width:none}.small .ppl small,.small .wx span{display:none}.small .al{margin-top:6px}
.small .ppl .p b{display:none}.small .ppl{gap:8px;grid-column:2;grid-row:1}.small .txt{display:grid;grid-template-columns:1fr auto}.small :is(.sen,.al,.wx,.bts){grid-column:1/-1}.small .bts{margin-top:6px}.small .hi{align-self:center}.small .hi+.sen{margin:0}
.bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:color-mix(in srgb,var(--t) 14%,transparent)}.bar i{position:absolute;inset:0 auto 0 0;background:var(--a)}.bar u{position:absolute;top:50%;width:11px;height:11px;margin:-5.5px;border-radius:50%;background:#ffd9a0;box-shadow:0 0 12px #ffb35c}.bar u.mo{background:var(--moon);box-shadow:0 0 12px var(--moon)}

/* ===== Glass: the sky through a pane ===== */
.vk.glass{--t:#f6f3ee;--m:#c9c5c2;--line:#ffffff26;--a:var(--curio-accent,#ffb777);--w:#ffb15c;--ok:#5fd39a;--gt:#f6f3eec9;--moon:#e9eefb;--sun:#ffd793;--win:#ffd58a;--sh:0 34px 60px -38px #000;--hl:inset 0 1px 0 #ffffff30}
.glass .skin{background:linear-gradient(112deg,#ffffff1c 0,#ffffff08 24%,transparent 24.2% 58%,#ffffff0d 58.2%,#ffffff05 72%,transparent 72.2%);box-shadow:inset 0 0 0 1px #ffffff14,inset 0 -40px 60px -40px #ffffff14;border-radius:inherit}
.glass.lt{--t:#1f1c19;--m:#5d564f;--line:#281e1420;--a:#cf6a26;--w:#e08a2c;--ok:#1f9a5f;--gt:#ffffffea;--moon:#fff;--win:#ffc24d;--sh:0 30px 50px -38px #281e1470;--hl:inset 0 1px 0 #fff}
.glass.lt .skin{background:linear-gradient(112deg,#ffffffa0 0,#ffffff30 24%,transparent 24.2% 58%,#ffffff50 58.2%,#ffffff20 72%,transparent 72.2%)}

/* ===== Aurora: curtains of light above the horizon ===== */
.vk.aurora{--r:var(--rad,var(--curio-radius,26px));--t:#eef7f7;--m:#aec2c8;--line:#8cffe626;--a:var(--curio-accent2,#7af0d0);--w:#ff9fb0;--ok:#4fd6c4;--gt:#eef7f7c4;--moon:#dffcff;--sun:#ffe2c4;--win:#ffcf8f}
.aurora .skin{opacity:calc(var(--au)*.62)}.aurora .skin div{position:absolute;left:-6%;right:-6%;top:-10%;height:70%;transform-origin:50% 0;-webkit-mask:linear-gradient(90deg,transparent,#000 12% 88%,transparent);mask:linear-gradient(90deg,transparent,#000 12% 88%,transparent)}
.aurora .skin div i{position:absolute;inset:0 -640px 0 0;background:linear-gradient(90deg,#46e6b4,#5cc8ff 33%,#a57bff 66%,#46e6b4) 0 0/640px 100%;-webkit-mask:var(--rays) 0 100%/640px 100% repeat-x;mask:var(--rays) 0 100%/640px 100% repeat-x;animation:dr calc(60s*var(--mv,1)) linear infinite;animation-delay:var(--dl)}
.aurora .skin div+div{opacity:.6;top:-24%}.aurora .skin div+div i{animation-duration:calc(41s*var(--mv,1));animation-direction:reverse}
@keyframes dr{to{transform:translateX(-640px)}}
.aurora :is(.tm b,.mq){background:linear-gradient(95deg,var(--g1),var(--g2) 55%,var(--g3));-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.06em}
.vk.aurora{--g1:#a5ffe4;--g2:#a8dcff;--g3:#d3bcff}.aurora .hi{font-weight:300;letter-spacing:.02em}
.aurora .al{background:linear-gradient(90deg,#ff9fb02e,#b68bff2e)}.aurora .arc.done{stroke-width:3}
.aurora.lt{--t:#12272b;--m:#43606a;--line:#146e6426;--a:#0d8f7d;--w:#e0567a;--ok:#0f9a89;--gt:#fffffff0;--g1:#0b7a64;--g2:#1f6fb0;--g3:#6b3fc8;--moon:#fff;--sun:#ff9d5c}.aurora.lt .tm{font-weight:300}.aurora.lt .hi{font-weight:400}.aurora.lt .ai{color:#fff}

/* ===== Pulse: flat colours and one heartbeat ===== */
.vk.pulse{--r:var(--rad,var(--curio-radius,var(--ha-card-border-radius,18px)));--t:#f2f2f2;--m:#a5a5ab;--line:#ffffff0d;--a:var(--curio-accent,#e8874a);--w:#e8874a;--ok:#3ccf8e;--gt:#ffffffb0;--sun:#e8874a;--moon:#8fb4f5;--win:#ffc27a;--pr:9px;--ri:12px}
.pulse .air{background:radial-gradient(circle at var(--sx) var(--sy),color-mix(in srgb,var(--s2) 100%,transparent) 0 74px,color-mix(in srgb,var(--s2) 62%,transparent) 74.5px 150px,color-mix(in srgb,var(--s2) 30%,transparent) 150.5px 250px,transparent 250.5px),var(--s0)}
.pulse .tm{font-weight:200}.pulse .arc{stroke-width:4}.pulse .arc.done{stroke-width:4}
.pulse .beat{fill:none;stroke:var(--d);stroke-width:2;transform-box:fill-box;transform-origin:center;animation:w-beat calc(2.6s*var(--mv,1)) ease-out infinite;animation-delay:var(--dl)}@keyframes w-beat{0%{transform:scale(.6);opacity:.9}70%,to{transform:scale(2.6);opacity:0}}
.pulse .al{background:color-mix(in srgb,var(--w) 15%,transparent);border-color:transparent;box-shadow:inset 3px 0 0 var(--w)}
.pulse.lt{--t:#212121;--m:#66666b;--line:#00000014;--gt:#212121c0;--moon:#3d6fd0;--win:#ffb95e;--a:#d9702f}

/* ===== Instrument: a panel with a clock, a window and lamps ===== */
.vk.instrument{--r:var(--rad,var(--curio-radius,18px));--t:#e9e6df;--m:#a5a299;--line:#3a3b40;--a:var(--curio-accent,var(--curio-led,#f0b04f));--w:var(--curio-led,#f0b04f);--ok:#6fdc8c;--gt:#e9e6dfb0;--sun:#ffd483;--moon:#e6ecf5;--win:#ffc65c;--nf:'Curio Scale','Barlow Semi Condensed','DIN Condensed','Roboto Condensed','Arial Narrow',Inter,sans-serif;--nw:300;--lit:#ffd08a;--tk1:#e9e6df4d;--tk5:var(--a);--pr:8px;--ri:10px;--bg:linear-gradient(180deg,#2a2b2f,#1d1e21);--hl:inset 0 1px 0 #ffffff14;--sh:0 30px 50px -34px #000}
.instrument .air,.instrument>.sky .stars{display:none}
.instrument .skin{background:repeating-linear-gradient(90deg,#ffffff05 0 var(--px1),transparent 0 var(--px3))}
/* the clock stands lit on the panel over the hour's own scale: a line for every minute, and the needle on the one it is */
.instrument .tm{color:var(--lit);text-shadow:0 0 32px color-mix(in srgb,var(--a) 34%,transparent);margin:0;padding-bottom:max(13px,.2em);line-height:.86;letter-spacing:0;font-size:calc(98px*var(--k,1))}.instrument .tm.ns{padding-bottom:0}
.instrument .scl{position:absolute;left:0;right:0;bottom:0;height:clamp(9px,.145em,20px);background:repeating-linear-gradient(90deg var(--pxin), #0000 0 var(--pxo), var(--tk5) 0 calc(var(--pxo) + var(--px1)), #0000 0 calc((100% - var(--px1) - .08px)/var(--n))) 0 0/100% 66% no-repeat,repeating-linear-gradient(90deg var(--pxin), #0000 0 var(--pxo), var(--tk1) 0 calc(var(--pxo) + var(--px1)), #0000 0 calc((100% - var(--px1) - .08px)/var(--n)/5)) 0 0/100% 42% no-repeat;--n:12}
.instrument .nd{position:absolute;inset:0;transition:transform .9s cubic-bezier(.3,1.3,.5,1)}.instrument .nd::before{content:'';position:absolute;left:-1px;top:0;bottom:0;width:2.5px;border-radius:2px;background:var(--a);box-shadow:0 0 9px var(--a)}
.instrument.small .scl{--n:6}@media (prefers-reduced-motion:reduce){.instrument .nd{transition:none}}
.instrument :is(.w-thin,.w-bold){--nf:'Curio Scale Digits','Curio Scale','Barlow Semi Condensed','DIN Condensed','Roboto Condensed','Arial Narrow',Inter,sans-serif}.w-bold .tm{font-synthesis:none}.instrument .w-bold{--nw:600}
.instrument .dt{font-family:var(--nf);letter-spacing:.09em;text-transform:uppercase;font-size:calc(16px*(.5 + .5*var(--k,1)));margin-top:9px}
.instrument .hi{text-transform:uppercase;letter-spacing:.2em;font-size:calc(16px*var(--k,1))!important}
.instrument .hi+.sen{margin-top:-4px}.instrument .wx b{color:#ffbf5e}
.instrument .al{background:linear-gradient(180deg,#ffc76a,#e09a34);color:#1f1300;border-color:#7a5012;box-shadow:0 0 26px -4px #f0b04f90,inset 0 1px 0 #ffe7b8;--t:#1f1300;--m:#4a3000}.instrument .ai{background:#1f1300;color:#ffc76a}.instrument .al.wc{background:linear-gradient(180deg,color-mix(in srgb,var(--w) 68%,#fff),color-mix(in srgb,var(--w) 86%,#fff));border-color:color-mix(in srgb,var(--w) 55%,#000);box-shadow:0 0 26px -4px color-mix(in srgb,var(--w) 60%,transparent),inset 0 1px 0 color-mix(in srgb,var(--w) 30%,#fff);--t:#14100a;--m:#2c2418}.instrument .al.wc .ai{color:color-mix(in srgb,var(--w) 68%,#fff)}
@container w (min-width:620px){.instrument .tm{font-size:calc(clamp(88px,10.8cqw,122px)*var(--k,1))}}.small.instrument .tm{font-size:calc(50px*var(--k,1))}
.instrument .sun{margin:4px 0 0!important}.instrument .rim{fill:none;stroke:#0a0a0b;stroke-width:5}.instrument .rim2{fill:none;stroke:#ffffff24;stroke-width:1}.instrument .tk{stroke:#a5a299;stroke-width:1}.instrument .tk.h{stroke:#f0b04f;stroke-width:2}.instrument .needle{stroke:#ff6a3d;stroke-width:2.5;stroke-linecap:round}.instrument .sun text{font:400 13.5px var(--nf);fill:var(--m)}
@container w (min-width:620px){.instrument .sun,.instrument .sun.first{align-self:center!important;margin:0!important}}@container w (min-width:620px){.instrument .bd{padding-bottom:26px}}@container w (min-width:620px) and (max-width:899px){.instrument:not(.small) .bd{display:grid;grid-template-columns:auto 1fr;align-items:center}.instrument:not(.small) .txt{grid-column:2;grid-row:1/span 2}.instrument .sun,.instrument .sun.first{width:236px;grid-column:1}.instrument .tm{font-size:calc(92px*var(--k,1))}}
.instrument.lt{--t:#24231e;--m:#5f5d56;--lit:#24231e;--tk1:#24231e52;--line:#c6c4bd;--a:#9a5f10;--ok:#23a052;--bg:linear-gradient(180deg,#eeede9,#dddbd5);--hl:inset 0 1px 0 #fff;--sh:0 26px 44px -34px #28261e90}.instrument.lt .tm{text-shadow:none}.instrument.lt .nd::before{box-shadow:none}.instrument.lt .wx b{color:#7a4a08}.instrument.lt .skin{background:repeating-linear-gradient(90deg,#00000006 0 var(--px1),transparent 0 var(--px3))}.instrument.lt .rim{stroke:#8b8981}.instrument.lt .tk{stroke:#77756c}.instrument.lt .tk.h{stroke:#b06a10}.instrument.lt .rim2{stroke:#fff}

/* ===== Thermal: the heat of the house in a thermal camera ===== */
.vk.thermal{--r:var(--rad,var(--curio-radius,14px));--t:#fff3ea;--m:#dcbfb4;--line:#ff8c3c30;--a:var(--curio-accent,#ffb02e);--w:#ff5b3b;--ok:#ffd36e;--gt:#fff3eacc;--sun:#fff3b0;--moon:#8d6cf0;--win:#fff3b0;--f:var(--curio-font,'Share Tech Mono','JetBrains Mono',ui-monospace,monospace);--nw:400;--pr:3px;--ri:4px;--star:#a98bff}
.thermal .tm{letter-spacing:-.03em}.thermal .hi{text-transform:uppercase;letter-spacing:.14em;font-weight:400;font-size:calc(19px*var(--k,1))!important}
.thermal .skin{background:linear-gradient(#fff,#fff) 12px 12px/16px 1px,linear-gradient(#fff,#fff) 12px 12px/1px 16px,linear-gradient(#fff,#fff) calc(100% - 12px) 12px/16px 1px,linear-gradient(#fff,#fff) calc(100% - 12px) 12px/1px 16px,linear-gradient(#fff,#fff) 12px calc(100% - 12px)/16px 1px,linear-gradient(#fff,#fff) 12px calc(100% - 12px)/1px 16px,linear-gradient(#fff,#fff) calc(100% - 12px) calc(100% - 12px)/16px 1px,linear-gradient(#fff,#fff) calc(100% - 12px) calc(100% - 12px)/1px 16px,repeating-linear-gradient(0deg,#0000001f 0 var(--px1),transparent 0 var(--px3));background-repeat:no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,no-repeat,repeat;opacity:.55}
.thermal .al{background:#2a0508b8;border-color:#ff5b3b}.thermal .ai{border-radius:3px}
.thermal .arc{stroke-dasharray:2 5}.thermal .arc.done{stroke-dasharray:none;stroke-width:3}.thermal .sight{fill:none;stroke:#fff;stroke-width:1.2}

.thermal.small .skin{background:repeating-linear-gradient(0deg,#0000001f 0 var(--px1),transparent 0 var(--px3))}

/* ===== without a sky: the background the theme's other cards have ===== */
.nosky .air,.nosky .stars,.aurora.nosky .skin,.glass.nosky .skin{display:none}
.glass.nosky{--bg:radial-gradient(120% 80% at 0 0,#ee9b5d1a,transparent 55%),radial-gradient(90% 70% at 100% 0,#5b9cf014,transparent 60%),linear-gradient(180deg,#ffffff0f,#ffffff05),#141518;--t:#f4f1ec;--m:#a8a29a}
.glass.nosky:not(.halt){--bg:radial-gradient(120% 80% at 0 0,#ee9b5d1a,transparent 55%),radial-gradient(90% 70% at 100% 0,#5b9cf014,transparent 60%),linear-gradient(180deg,#ffffff0f,#ffffff05),var(--ha-card-background,var(--card-background-color,#141518))}
.glass.nosky.lt{--bg:radial-gradient(120% 80% at 0 0,#ee9b5d21,transparent 55%),radial-gradient(90% 70% at 100% 0,#5b9cf01c,transparent 60%),linear-gradient(180deg,#fff,#f6f4f1);--t:#1f1c19;--m:#5d564f}
.aurora.nosky{--bg:radial-gradient(120% 90% at 0 0,#26beaa33,transparent 55%),radial-gradient(90% 80% at 100% 0,#7c4dff33,transparent 60%),linear-gradient(180deg,#0e161a,#0b0c14)}
.aurora.nosky.lt{--bg:radial-gradient(120% 90% at 0 0,#26beaa33,transparent 55%),radial-gradient(90% 80% at 100% 0,#7c4dff26,transparent 60%),linear-gradient(180deg,#f5fbfb,#f4f2fb)}
.pulse.nosky{--bg:var(--ha-card-background,var(--card-background-color,#141416))}.pulse.nosky.own{--bg:#1c1c1e}.pulse.nosky.own.lt{--bg:#fff}
.instrument.nosky{--bg:linear-gradient(180deg,#2a2b2f,#1d1e21)}.instrument.nosky.lt{--bg:linear-gradient(180deg,#eeede9,#dddbd5)}
.thermal.nosky{--bg:#0a0809}

/* ===== the person's own choices. Without them nothing here counts ===== */
.vk.d-compact{--dk:.72;--pad:16px}.vk.d-airy{--dk:1.35;--pad:29px}
.vk.no-border{border-width:0;--hl:0 0 #0000}.glass.no-border .skin{box-shadow:inset 0 -40px 60px -40px #ffffff14}.vk.no-shadow{--sh:0 0 #0000}
.still .fx{display:none}.still .sky *,.still .ray,.still .ray path,.still .story p span,.still .mk .rg,.still .beat,.still .front *{animation:none!important}
/* a background with a strength: the sky and the ground fade together, and what is written stays as clear as it was */
.vk.op{background:none}.op .sky,.op:not(.instrument) .front,.op .soil,.op .hill{opacity:var(--op)}.op.aurora .skin{opacity:calc(var(--au)*.62)}
.op:is(.nosky,.instrument)::before{content:'';position:absolute;inset:0;z-index:-2;border-radius:inherit;background:var(--bg,var(--s0));opacity:var(--op)}
.op:is(.glass,.aurora){-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px)}
/* a dark card on a light dashboard: what shines through is dimmed, or white text would stand on white */
.op.halt:not(.lt){-webkit-backdrop-filter:blur(20px) brightness(.22) saturate(.8);backdrop-filter:blur(20px) brightness(.22) saturate(.8)}
/* no background: the sun's line, the horizon and the house are drawn right on the dashboard, in the colour of the text */
.vk.none{background:none!important;--sh:0 0 #0000;--hl:0 0 #0000;border-width:0;--pad:4px;--gt:var(--m)}.none .sky,.none .soil,.none .hill{display:none}.none .bd{--pad:4px!important;padding-top:4px}.none .tm{margin-left:0}
.op .rise,.none .rise{display:inline;fill:none;stroke:color-mix(in srgb,var(--t) 26%,transparent);stroke-width:1.2}
.none .sun{--grd:color-mix(in srgb,var(--t) 38%,transparent)}.none .wall{fill:color-mix(in srgb,var(--t) 20%,transparent)!important}.none .roof{fill:color-mix(in srgb,var(--t) 42%,transparent)}
.none.thermal.halt{--t:var(--primary-text-color,#212121);--m:var(--secondary-text-color,#66666b);--a:#c8501a}.none.thermal.halt .al{--t:#fff3ea;--m:#dcbfb4}.none.thermal.halt .sight{stroke:var(--t)}.none.thermal.halt .p i{--ok:#c8501a}
.none .bar{border-radius:9px}
.ta-center{text-align:center}.ta-right{text-align:right}
.ta-center .clk{align-items:center}.ta-right .clk{align-items:flex-end}.ta-center :is(.wx,.ppl,.dys,.bts){justify-content:center}.ta-right :is(.wx,.ppl,.dys,.bts){justify-content:flex-end}
.ta-center :is(.sen,.al){margin-left:auto;margin-right:auto}.ta-right :is(.sen,.al){margin-left:auto}.vk .al p{text-align:left}.vk .p{text-align:left}.ta-center .tm{margin-left:0}
:host([stacked]) .sun svg{max-width:620px;margin-inline:auto}
.acc.instrument:not(.lt){--lit:color-mix(in srgb,var(--a) 62%,#fff)}.acc.instrument .wx b{color:var(--a)}.acc.instrument .tk.h{stroke:var(--a)}.acc .bar u:not(.mo){background:var(--a);box-shadow:0 0 12px var(--a)}
.vk .col{--t:var(--bc);color:var(--bc);--g1:var(--bc);--g2:var(--bc);--g3:var(--bc)}.vk .col .tm,.vk .col .wx b{color:var(--bc)}.instrument .col{--a:var(--bc)}.vk .col .dt,.vk .col :is(small,span:not(.mq)){color:color-mix(in srgb,var(--bc) 78%,transparent)}.vk .sen.col{color:color-mix(in srgb,var(--bc) 86%,transparent)}.vk .wx.col b{color:var(--bc)}
.w-thin{--nw:200}.w-normal{--nw:400}.w-bold{--nw:650}.vk.aurora :is(.w-thin,.w-normal,.w-bold) .tm{font-weight:var(--nw)}.vk :is(.w-thin,.w-normal,.w-bold) .tm{font-weight:var(--nw)}
.sec{font-variant-numeric:tabular-nums;min-width:1.3em;display:inline-block;text-align:left}
/* a bigger clock never grows past the card. Thermal's letters are all as wide as each other, so its clock is the widest */
.sz .tm,.ext .tm{max-width:100%;white-space:nowrap}
.wm{display:inline-flex;align-items:center;gap:4px}.vk .wm ha-icon{font-size:calc(17px*var(--k,1));color:var(--m)}
.dys{display:flex;gap:4px 20px;flex:1 0 100%;max-width:420px;margin-top:4px}.ta-center .dys{max-width:none}.dys>div{flex:0 1 auto;min-width:34px;display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center}.dys small{font-size:calc(12.5px*var(--k,1))}.dys small::first-letter{text-transform:uppercase}.dys b{font-size:calc(15px*var(--k,1))}.small .dys,.small .wm{display:none}
@container (max-width:619px){.vk:not(.small) .sz .tm{font-size:min(calc(88px*var(--k,1)),33cqw)}.vk:not(.small) .ext .tm{font-size:min(calc(88px*var(--k,1)),25cqw)}.vk:not(.small) .two .tm{font-size:min(calc(88px*var(--k,1)),22cqw)}.thermal:not(.small) .sz:not(.ext) .tm{font-size:min(calc(88px*var(--k,1)),29cqw)}.instrument:not(.small) .sz .tm{font-size:min(calc(98px*var(--k,1)),32cqw)}.instrument:not(.small) .ext .tm{font-size:min(calc(98px*var(--k,1)),25cqw)}.instrument:not(.small) .two .tm{font-size:min(calc(98px*var(--k,1)),21cqw)}}

/* the text glides when there is no room, and only the side with hidden text fades */
.mq{display:inline}.hi{overflow:hidden;white-space:nowrap;max-width:100%;padding-bottom:.12em;margin-bottom:-.12em}
.scroll{--cc-fr:14px;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 var(--cc-fl),#000 calc(100% - var(--cc-fr)),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 var(--cc-fl),#000 calc(100% - var(--cc-fr)),transparent 100%)}
.scroll>.mq{display:inline-block;will-change:transform}
.wrap .hi{white-space:normal}

@container w (min-width:1000px){
 .mid3:not(.bigc):not(.trv) .bd{display:grid;grid-template-columns:minmax(max-content,1fr) minmax(260px,max-content) minmax(var(--sw,0px),1fr);--sw:30%}.mid3:not(.bigc).rev:not(.trv) .bd{grid-template-columns:minmax(var(--sw,0px),1fr) minmax(260px,max-content) minmax(max-content,1fr)}.mid3:not(.bigc):not(.trv) .bd:not(:has(.sun)){--sw:0px}
 .mid3:not(.bigc):not(.trv) :is(.clk,.txt,.sun){grid-row:1;min-width:0}.mid3:not(.bigc):not(.trv) .txt{grid-column:2}.mid3:not(.bigc):not(.trv) .clk{grid-column:1;justify-self:start}.mid3:not(.bigc):not(.trv) .sun{grid-column:3;justify-self:end;width:calc(100% + var(--pad));max-width:calc(36cqw + var(--pad)*.4)}
 .mid3:not(.bigc).instrument:not(.trv) .sun{width:100%}.mid3:not(.bigc).rev:not(.trv) .clk{grid-column:3;justify-self:end}.mid3:not(.bigc).rev:not(.trv) .sun{grid-column:1;justify-self:start}
}
/* a big clock needs a wider card for it */
@container w (min-width:1300px){
 .mid3.bigc:not(.trv) .bd{display:grid;grid-template-columns:minmax(max-content,1fr) minmax(260px,max-content) minmax(var(--sw,0px),1fr);--sw:30%}.mid3.bigc.rev:not(.trv) .bd{grid-template-columns:minmax(var(--sw,0px),1fr) minmax(260px,max-content) minmax(max-content,1fr)}.mid3.bigc:not(.trv) .bd:not(:has(.sun)){--sw:0px}
 .mid3.bigc:not(.trv) :is(.clk,.txt,.sun){grid-row:1;min-width:0}.mid3.bigc:not(.trv) .txt{grid-column:2}.mid3.bigc:not(.trv) .clk{grid-column:1;justify-self:start}.mid3.bigc:not(.trv) .sun{grid-column:3;justify-self:end;width:calc(100% + var(--pad));max-width:calc(36cqw + var(--pad)*.4)}
 .mid3.bigc.instrument:not(.trv) .sun{width:100%}.mid3.bigc.rev:not(.trv) .clk{grid-column:3;justify-self:end}.mid3.bigc.rev:not(.trv) .sun{grid-column:1;justify-self:start}
}
/* sentences with a place of their own */
.nz{min-width:0;max-width:100%;box-sizing:border-box;display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center}.ta-center .nz{justify-content:center}.z-clock{margin-top:9px}
.nt{--nk:var(--nc,var(--t));--ic:var(--nc,var(--a));display:inline-flex;align-items:center;gap:7px;color:var(--t);font-size:calc(14px*var(--k,1));line-height:1.25;border-radius:99px;min-width:0;text-align:left}
.nt ha-icon{--mdc-icon-size:calc(18px*var(--k,1));width:calc(18px*var(--k,1));height:calc(18px*var(--k,1));color:var(--ic);flex:none;display:inline-flex}
.nt b{font-weight:600;font-variant-numeric:tabular-nums;text-wrap:balance}.nt{max-width:100%;flex-wrap:nowrap}.nt b,.nt small{min-width:0;overflow-wrap:anywhere}.nt span{overflow-wrap:anywhere}.nt.n-pill b{flex:0 1 auto;max-width:60%}.n-number b{padding-bottom:3px}.nt small{font-size:calc(13px*var(--k,1));color:color-mix(in srgb,var(--t) 78%,transparent)}
.n-pill{padding:calc(7px*var(--k,1)) calc(14px*var(--k,1)) calc(7px*var(--k,1)) calc(10px*var(--k,1));background:color-mix(in srgb,var(--nc,var(--t)) 13%,transparent);border:1px solid color-mix(in srgb,var(--nc,var(--t)) 24%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.n-tile{display:grid;grid-template-columns:auto 1fr;gap:1px 8px;align-items:center;padding:calc(10px*var(--k,1)) calc(15px*var(--k,1)) calc(10px*var(--k,1)) calc(12px*var(--k,1));border-radius:var(--ri,16px);background:color-mix(in srgb,var(--nc,var(--t)) 11%,transparent);border:1px solid color-mix(in srgb,var(--nc,var(--t)) 20%,transparent);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.n-tile b{font:300 calc(24px*var(--k,1))/1.1 var(--nf);letter-spacing:-.02em}.n-tile small{grid-column:1/-1}
.n-number{display:grid;gap:0;text-align:inherit}.n-number ha-icon{display:none}.n-number b{font:var(--nw,200) calc(38px*var(--k,1))/1.05 var(--nf);letter-spacing:-.03em;color:var(--nk)}
.n-text{font-size:calc(15px*var(--k,1));color:color-mix(in srgb,var(--t) 84%,transparent)}.n-text span{min-width:0;text-wrap:balance}.n-text b{white-space:normal;color:var(--nk)}
.z-sun{padding:0 var(--pad) 10px;justify-content:center;position:relative;z-index:1}.ta-center .z-sun{justify-content:center}
.nz:has(.n-number){gap:10px 24px}@container w (max-width:400px){.z-sun{gap:6px;padding-inline:12px}.n-tile{--k:.9;padding-inline:9px 10px}}.instrument .z-sun{padding-bottom:18px;gap:6px}.instrument .n-tile{padding-inline:10px 11px}.gn .nz{gap:6px 20px;justify-content:space-between}@container w (min-width:620px){.gn .nz{justify-content:flex-start;gap:6px 12px}}.gn .n-pill,.gn .n-tile{-webkit-backdrop-filter:none;backdrop-filter:none}
.hd,.l2{display:contents}
@container w (max-width:719px){
 .much:not(.jr) .bd{align-items:center;gap:9px 16px}.much:not(.jr) .txt{display:contents}.much:not(.jr) .txt>*{flex:1 1 100%;min-width:0;max-width:100%;margin:0;box-sizing:border-box}
 .much:not(.jr) .clk{order:-2!important}.much.tf:not(.jr) .clk{order:-1!important}.much:not(.jr) .txt>.hd{order:-1!important;display:flex;flex-direction:column;gap:7px;flex:1 1 128px}.much.tf:not(.jr) .txt>.hd{order:-2!important}
 .much:not(.jr) .l2{order:99;display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px}.much .l2:empty{display:none}.much .hd .hi{align-self:stretch}
 .much .l2 .ppl{gap:8px}.much .l2 .p{gap:0}.much .l2 .wx{gap:4px 6px}.much .l2{gap:6px 11px}
 .ta-center.much .l2{justify-content:center}.ta-right.much .l2{justify-content:flex-end}.ta-center.much .bd{justify-content:center}
 .much .nz .n-pill :is(b,small){flex:0 1 auto}.much .nz .n-pill b{flex-shrink:0;max-width:66%}
}
.small .z-text{grid-column:1/-1;margin-top:5px;gap:6px}.small .nt{--k:.88}.small .n-number{display:inline-flex;flex-wrap:wrap;gap:0 7px}.small .n-number b{font-size:19px}
/* the sun may only slide up under the text when nothing stands above it */
@container w (min-width:620px) and (max-width:899px){.sun.sun:has(.z-sun){margin-top:0!important}.vk:not(.instrument) .sun.sun:not(.last){margin-bottom:0!important}}
.clk .z-clock{width:0;min-width:max(100%,min(230px,34cqw))}
.gn{display:grid;gap:10px}
/* with room to spare the buttons share the line with what stands on the ground. In the middle or in full width they keep a line of their own */
@container w (min-width:620px){.gn{display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px}.gn>*{flex:0 1 auto;min-width:0;max-width:100%}.gn>.bts:is(.al-center,.fill,.lanes),.ta-center .gn>.bts:not(.al-left,.al-right){flex:1 0 100%}.gn>.bts.al-right,.ta-right .gn>.bts:not(.al-left){margin-left:auto}.gn>.nz:only-child,.gn>.bts:only-child{flex:1 1 100%}}
/* on a phone the ground lies right below the sun and its times, so nothing comes between them, and what stands on it lies like the rest of the card */
@container w (max-width:619px){.gl:not(.trv) .sun{order:98!important;margin-bottom:0;clip-path:inset(-900px -3000px 0)}.gl:not(.trv) .gr{margin-top:calc(-14px*var(--dk,1) - 1px);padding-top:7px}
 .ta-center .gn .nz{justify-content:center}.ta-right .gn .nz{justify-content:flex-end}.ta-center .gn .n-text span{text-align:center}.gn .n-tile{flex:1 1 40%}}
:host([stacked]) .gl:not(.trv) .sun{order:98!important;margin-bottom:0;clip-path:inset(-900px -3000px 0)}:host([stacked]) .gl:not(.trv) .gr{margin-top:calc(-14px*var(--dk,1) - 1px);padding-top:7px}
.n-text.bare small{font-size:inherit;color:inherit}.n-text.bare{gap:5px}.small .nz{column-gap:8px}.small .nt.bare{margin-inline:2px}.ta-center.small .n-text span{text-align:center}
/* a colour of your own stays readable on a light card */
:is(.lt,.none.halt) .nt.nc{--nk:color-mix(in srgb,var(--nc) 34%,var(--t));--ic:color-mix(in srgb,var(--nc) 58%,var(--t))}
.still :is(.ping,.soft,.ev,.bar em){animation:none}.sole small{color:var(--t);font-size:calc(14px*var(--k,1))}.n-tile.sole small{grid-column:auto}.n-number.sole small{font-size:calc(17px*var(--k,1))}.nt.go{cursor:pointer}
/* AM and PM beside it in a very narrow card */
@container (max-width:310px){.vk:not(.small) .clk:not(.sz,.ext,.two) .tm:has(small){font-size:min(calc(88px*var(--k,1)),25cqw)}}
@container (max-width:330px){.thermal:not(.small) .sz:not(.ext) .tm{font-size:min(calc(88px*var(--k,1)),26cqw)}.thermal:not(.small) .ext .tm,.thermal:not(.small) .clk:not(.sz) .tm:has(small){font-size:min(calc(88px*var(--k,1)),21cqw)}}
/* a moment by itself */
.ping{fill:none;stroke:var(--c);stroke-width:1.6;opacity:0;transform-box:fill-box;transform-origin:center;animation:ping 3.3s ease-out var(--d) 4}@keyframes ping{0%{opacity:.9;transform:scale(.8)}to{opacity:0;transform:scale(3.4)}}
.soft{position:absolute;inset:0;background:radial-gradient(75% 95% at var(--sx) var(--sy),color-mix(in srgb,var(--c) 46%,transparent),transparent 74%);animation:fin 2.6s ease-out both}.soft.out{opacity:0;transition:opacity 1s}
.sun text.nw{display:inline;font-size:13px;font-weight:600;fill:color-mix(in srgb,var(--c) 45%,#fff);animation:fin 1.4s ease-out both}
.ev{color:color-mix(in srgb,var(--c) 55%,var(--t));-webkit-text-fill-color:currentColor;animation:evi 1.3s cubic-bezier(.2,.7,.2,1) both}.ev.out{opacity:0;transition:opacity .9s}@keyframes evi{from{opacity:0;filter:blur(6px);transform:translateY(5px)}}
/* the compact strip */
.bar.rich{height:4px;left:22px;right:22px;bottom:13px;border-radius:9px}.bar.rich i{border-radius:9px}.small:has(.bar.rich) .bd,.jr .bd{padding-bottom:calc(20px*var(--dk,1) + 10px)}.bar s{position:absolute;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:var(--c);z-index:1;box-shadow:0 0 0 2px var(--s2)}.bar s.done{opacity:.55}.bar s.nx::after{content:'';position:absolute;inset:-4px;border-radius:50%;border:1.3px solid var(--c);animation:mkp 3.2s ease-out infinite}
.bar u{z-index:2}.bar em{position:absolute;top:50%;width:150px;height:90px;margin:-45px -75px;background:radial-gradient(closest-side,var(--c),transparent);opacity:.75;animation:fin 2s both}
.bar.rich u{width:14px;height:14px;margin:-7px}.small .bd{position:relative}
.jr{box-sizing:border-box;min-height:var(--trh);display:flex}.jr .bd{width:100%;flex-wrap:nowrap;padding-right:52px!important;align-items:center}.jr .story.mini{display:block;flex:1 1 0;min-width:0}.jr .story .whn{font-size:14px;font-weight:600;line-height:1.3}.jr .story p{margin:1px 0 0;font-size:14.5px;font-weight:400;line-height:1.3;max-width:none;text-wrap:pretty}
.jr .x{all:unset;position:absolute;right:6px;top:50%;margin-top:-24px;width:44px;height:44px;display:grid;place-items:center;color:var(--m);cursor:pointer}.jr .x:focus-visible{outline:2px solid var(--a);border-radius:50%}
.vk .scrub.sb{display:block;position:absolute;left:22px;right:22px;bottom:0;padding:16px 0 13px;cursor:grab}.sb .ln{height:4px;margin:0}.sb s{position:absolute;top:50%;width:9px;height:9px;margin:-4.5px;border-radius:50%;background:var(--c);box-shadow:0 0 0 2px var(--s2)}.sb s.on{box-shadow:0 0 0 2px #fff}.sb .ln u{width:15px;height:15px;margin:-7.5px}

/* messages with a place, a look, a weight and buttons of their own */
.als{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;min-width:0;max-width:100%}.ta-center .als{justify-content:center}.ta-right .als{justify-content:flex-end}.small .als{grid-column:1/-1;margin-top:6px}
.vk .al.v2{position:relative;flex-wrap:wrap;gap:8px 12px;margin:0}.vk .al.v2:not(.k-pill){container:al/inline-size}
.al.v2 .ai{align-self:flex-start}.al.v2 p{flex:1 1 0;overflow-wrap:break-word}
.ab{display:flex;flex-wrap:wrap;gap:7px;order:9;flex:1 0 100%;padding:0 6px 2px 46px}
.vk .abt{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:38px;padding:4px 15px;border-radius:min(var(--ri,12px),12px);font-size:calc(14px*var(--k,1));font-weight:600;line-height:1.2;color:var(--t);background:color-mix(in srgb,var(--bt,var(--t)) 15%,transparent);border:1px solid color-mix(in srgb,var(--bt,var(--t)) 26%,transparent);touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .2s,transform .12s}
.abt ha-icon{--mdc-icon-size:18px;width:18px;height:18px;color:var(--bt,currentColor)}.abt:not(.inert):active{transform:scale(.97)}.vk .abt:disabled{opacity:.45}.vk .abt.armed{background:var(--t);color:var(--s0,#111);border-color:transparent}
@media (hover:hover){.vk .abt:not(:disabled,.armed,.inert):hover{background:color-mix(in srgb,var(--bt,var(--t)) 25%,transparent)}}
@container al (min-width:440px){.ab{order:0;flex:0 1 auto;padding:0;max-width:calc(100% - 285px);justify-content:flex-end}.al.v2 .ai{align-self:center}}
@container al (max-width:235px){.al.v2 .ai{display:none}.ab{padding-left:0}}
.abt span{overflow:hidden;text-overflow:ellipsis}.abt small{display:block;font-weight:400;font-size:calc(12px*var(--k,1));opacity:.8}.vk .abt{max-width:100%}.vk .abt.inert{cursor:default}.vk .abt.on{border-color:color-mix(in srgb,var(--bt,var(--t)) 60%,transparent)}.vk .abt:has(>ha-icon:only-child,>ha-state-icon:only-child){padding-inline:10px}.abt ha-state-icon{--mdc-icon-size:18px;width:18px;height:18px;color:var(--bt,currentColor);display:inline-flex;flex:none}
.each{order:10;flex:1 0 100%;display:flex;flex-wrap:wrap;gap:6px;padding:0 6px 4px 46px}.vk .each button{min-height:36px;padding:3px 13px;border-radius:99px;font-size:calc(13.5px*var(--k,1));color:var(--t);background:color-mix(in srgb,var(--t) 11%,transparent);border:1px solid color-mix(in srgb,var(--t) 18%,transparent);max-width:100%;overflow-wrap:anywhere;text-align:left}.vk .k-pill .each{padding:2px 4px 6px 24px}@container al (max-width:235px){.each{padding-left:0}}
/* at the top, in the full width */
.a-top{position:relative;padding:14px 22px 0;flex-direction:column;flex-wrap:nowrap;align-items:stretch}.vk .a-top .al.v2{max-width:none}
.none .a-top{padding:4px 4px 0}@container w (min-width:620px){.a-top{padding:18px 30px 0}.vk .a-top~.bd{padding-top:18px}}.small .a-top.a-top{margin:0;padding:14px 20px 0}
/* filled and first at the top it is a band from edge to edge. The rest of the messages there keep their air */
.vk .a-top .al.k-fill:first-child{margin:-14px -22px 0;width:auto;border-radius:0;border-width:0 0 1px;padding:10px 14px 10px 22px}@container w (min-width:620px){.vk .a-top .al.k-fill:first-child{margin:-18px -30px 0;padding:9px 22px 9px 30px}}.vk.small .a-top .al.k-fill:first-child{margin:-14px -20px 0;padding-inline:20px 12px}.vk .a-top .al.k-fill:first-child+.al{margin-top:6px}.vk.none .a-top .al.k-fill:first-child{margin:0;border-radius:var(--ri,16px)}
.vk .a-top .al.k-pill,.vk .a-top .al.k-line{align-self:flex-start}.vk.ta-center .a-top .al.k-pill{align-self:center}.vk .a-top .al.k-line{width:100%}
.gn>.als{flex:1 1 300px}.a-sun{margin-bottom:0}.a-clock .al.v2{max-width:none}
/* filled */
.vk .al.v2.k-fill{--t:#1a0f04;--m:#1a0f04c0;color:#1a0f04;background:var(--w);border-color:color-mix(in srgb,var(--w) 70%,#fff);box-shadow:none}.vk .al.v2.k-fill .ai{background:#00000022;color:inherit}.vk .al.v2.k-fill p small{color:#1a0f04d9}
.vk .al.v2.k-fill .abt{background:#1a0f04;color:#fff;border-color:transparent}.vk .al.v2.k-fill .abt.armed{background:#fff;color:#1a0f04}
/* a pill: one short line */
.vk .al.v2.k-pill{display:inline-flex;flex-wrap:wrap;width:auto;max-width:100%;gap:4px 8px;padding:4px 5px 4px 12px;min-height:40px;border-radius:22px;box-shadow:none}.vk .al.v2.k-pill .ai{width:auto;height:auto;background:none;color:var(--w);align-self:center;font-size:15px}
.vk .al.v2.k-pill p{flex:0 1 auto;font-size:calc(14px*var(--k,1));padding-right:4px;max-width:calc(100% - 66px)}.vk .al.v2.k-pill p small{display:inline-block;margin-left:7px}@container w (max-width:619px){.vk .al.v2.k-pill p{flex:0 1 auto}.vk .al.v2.k-pill:has(.ab) p{flex:1 1 0}.vk .al.v2.k-pill .ab.ab{order:9;flex:1 0 100%;padding:0 0 4px 26px}.vk .al.v2.k-pill p small{margin-left:0;margin-right:7px}}@container w (min-width:620px){.vk .al.v2.k-pill .ab{order:0;flex:0 1 auto;padding:0}}.vk .al.v2.k-pill .abt{min-height:32px;padding:3px 13px;border-radius:99px;font-size:calc(13px*var(--k,1))}.vk .al.v2.k-pill .x{width:32px;height:32px}.vk .al.v2.k-pill:not(:has(.x,.ab,.n)){padding-right:14px}
/* without a frame */
.vk .al.v2.k-line{background:none;border-color:transparent;box-shadow:none;padding:2px 0}.vk .al.v2.k-line .ai{background:color-mix(in srgb,var(--w) 20%,transparent);color:var(--w)}
/* calm: the card's own colours */
.vk .al.v2.l-calm:not(.k-line){background:color-mix(in srgb,var(--t) 9%,transparent);border-color:color-mix(in srgb,var(--t) 17%,transparent);box-shadow:none}.vk .al.v2.l-calm:not(.own){--w:var(--m)}.vk .al.v2.l-calm:not(.k-pill) .ai{background:color-mix(in srgb,var(--w) 22%,transparent);color:color-mix(in srgb,var(--w) 60%,var(--t))}.vk .al.v2.l-calm p{font-weight:500}
.vk .al.v2.l-calm.k-fill{background:#f1ede7;border-color:#fff}.vk .al.v2.l-calm.k-fill .ai{background:#1a0f041c;color:#1a0f04}
/* urgent: red, first, and with a frame that breathes until it is solved */
.vk .al.v2.l-urgent:not(.own){--w:#ff6558}.vk .al.v2.l-urgent::after{content:'';position:absolute;inset:-1px;border:2px solid var(--w);border-radius:inherit;pointer-events:none;animation:urg 2.2s ease-in-out infinite}.vk .al.v2.l-urgent.k-fill::after{border-color:#fff}.vk .al.v2.l-urgent.k-line::after{display:none}.vk .a-top .al.v2.l-urgent.k-fill:first-child::after{border:0;background:#fff;opacity:0;z-index:-1;animation-name:urt}.vk .al.v2.l-urgent.k-fill{isolation:isolate}@keyframes urt{50%{opacity:.2}}.vk .al.v2.l-urgent.k-line .ai{background:var(--w);color:#1a0f04}@keyframes urg{0%,to{opacity:.05}50%{opacity:.9}}
.vk .al.v2.l-urgent:is(.k-card,.k-pill){background:color-mix(in srgb,var(--w) 26%,transparent);border-color:color-mix(in srgb,var(--w) 60%,transparent)}
/* light cards: an icon in a light colour is darkened, so it can be seen. The ground is dark there too */
.lt .al.v2:is(.k-pill,.k-line):not(.l-calm) .ai{color:color-mix(in srgb,var(--w) 62%,#1f1c19)}.lt:is(.glass,.aurora) .gr .al.v2:is(.k-pill,.k-line):not(.l-calm) .ai{color:var(--w)}.lt .al.v2.l-urgent.k-line .ai{color:#1a0f04!important}
/* Instrument: a card is a lit lamp panel, the quiet ones are the panel itself */
.vk.instrument .al.v2:is(.k-pill,.k-line,.l-calm:not(.k-fill)){--t:#e9e6df;--m:#a5a299;color:var(--t)}.vk.instrument.lt .al.v2:is(.k-pill,.k-line,.l-calm:not(.k-fill)){--t:#24231e;--m:#5f5d56}
.vk.instrument .al.v2:is(.k-pill,.l-calm:not(.k-fill,.k-line)){background:linear-gradient(180deg,#3a3b40,#26272b);border-color:#0d0d0e;box-shadow:inset 0 1px 0 #ffffff1f}.vk.instrument.lt .al.v2:is(.k-pill,.l-calm:not(.k-fill,.k-line)){background:linear-gradient(180deg,#fff,#e4e2dc);border-color:#b9b7af}
.vk.instrument .al.v2.k-card:not(.l-calm){background:linear-gradient(180deg,color-mix(in srgb,var(--w) 80%,#fff),var(--w));border-color:color-mix(in srgb,var(--w) 45%,#000)}.vk.instrument .al.v2.k-card:not(.l-calm) .ai{color:var(--w)}
.vk.thermal .al.v2:is(.k-card,.k-pill):not(.l-calm){background:color-mix(in srgb,var(--w) 24%,#1a0308d0);border-color:var(--w)}.vk.thermal .al.v2.k-pill{border-radius:4px}.vk.thermal .al.v2.k-pill .abt{border-radius:3px}
.still .al.v2.l-urgent:not(.k-fill)::after{opacity:.6}

/* nobody sees it: everything stands still */
:host([away]) .vk *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.vk *{animation:none!important}}
`;
