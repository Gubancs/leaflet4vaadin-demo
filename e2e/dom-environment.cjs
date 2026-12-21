// Exercise the real Leaflet client without a browser process or network.
const fs = require('node:fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const { createCanvas, loadImage, Path2D } = require('@napi-rs/canvas');
const assert = require('node:assert/strict');
const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => {
  if (error.type !== 'css-parsing') {
    console.error(error.message, error.cause?.stack);
    errors.push(error.message);
  }
});
const {execFileSync} = require('node:child_process');
const gallery = process.env.EXPORT_GALLERY;
const canvases = new WeakMap();
let background;
module.exports = function createDom(file) {
const dom = new JSDOM(fs.readFileSync(file,'utf8'), {
  runScripts: 'dangerously', pretendToBeVisual: true, virtualConsole, url: 'https://localhost/',
  beforeParse(w) {
    w.matchMedia = () => ({matches:true});
    w.ResizeObserver = class { observe(){} disconnect(){} };
    w.SVGSVGElement.prototype.createSVGRect = () => ({});
    for (const [field, size] of [['clientWidth',1106], ['clientHeight',826]]) {
      Object.defineProperty(w.HTMLElement.prototype, field, {get: () => size});
    }
    w.Path2D = Path2D;
    // jsdom has no layout or image decoder. Rasterize the exact SVG viewport with librsvg.
    w.HTMLImageElement.prototype.decode = async function() {
      if (!background) {
        const original = fs.readFileSync('src/main/resources/META-INF/resources/maps/budapest.svg', 'utf8');
        const svg = original.replace('width="5592" height="5382" viewBox="-2796 -2691 5592 5382"',
             'width="2212" height="1652" viewBox="-553 -413 1106 826"');
        const png = execFileSync('rsvg-convert',[], {input:svg,maxBuffer:16000000});
        background = await loadImage(png);
      }
    };
    for (const key of ['width','height']) {
      const proto = w.HTMLCanvasElement.prototype;
      const descriptor = Object.getOwnPropertyDescriptor(proto,key);
      Object.defineProperty(proto,key,{...descriptor,set(value) {
        descriptor.set.call(this,value);
        const bitmap = canvases.get(this);
        if (bitmap) bitmap[key] = value;
      }});
    }
    w.HTMLCanvasElement.prototype.getContext = function() {
      if (!canvases.has(this)) {
        const canvas = createCanvas(this.width, this.height);
        canvases.set(this,canvas);
        const context = canvas.getContext('2d');
        // Browser Canvas coerces string stop positions to numbers. Native Canvas needs explicit conversion.
        const linear = context.createLinearGradient.bind(context);
        context.createLinearGradient = (...args) => {
          const gradient = linear(...args);
          const add = gradient.addColorStop.bind(gradient);
          gradient.addColorStop = (offset, color) => add(Number(offset),color);
          return gradient;
        };
        const draw = context.drawImage.bind(context);
        context.drawImage = (source,...args) => source instanceof w.HTMLImageElement
          ? draw(background,0,0,1106,826) : draw(canvases.get(source) ?? source,...args);
      }
      return canvases.get(this).getContext('2d');
    };
  }
});
const w = dom.window;
const one = selector => w.document.querySelector(selector);
const many = selector => w.document.querySelectorAll(selector);
const next = () => new Promise(resolve => w.requestAnimationFrame(() => w.requestAnimationFrame(() => resolve())));
return {w,one,many,next,errors,canvases,assert,gallery,fs};
};
