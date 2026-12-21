// Export only the local illustration. No third-party tile requests or cross-origin canvas reads.
function pill(ctx, x, y, width, height, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

function caption(ctx, text, x, y, size, weight, color, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px Helvetica, Arial, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawSymbol(ctx, x, y, label, title, fill) {
  ctx.save();
  ctx.shadowColor = '#10293b55';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  pill(ctx,x-18,y-18,36,36,18,'white');
  ctx.restore();
  pill(ctx,x-15,y-15,30,30,15,fill);
  caption(ctx,label,x,y+1,14,700,'white','center');
  if (title) {
    ctx.font = '600 13px Helvetica, Arial, sans-serif';
    const width = Math.ceil(ctx.measureText(title).width) + 22;
    pill(ctx,x-width/2,y-52,width,27,7,'#102d34');
    caption(ctx,title,x,y-37,13,600,'white','center');
  }
}

function drawPaths(ctx, map) {
  const offset = map.layerPointToContainerPoint([0,0]);
  ctx.save();
  ctx.translate(offset.x,offset.y);
  for (const element of map.getPane('overlayPane').querySelectorAll('svg path')) {
    if (!element.hasAttribute('d')) continue;
    const path = new Path2D(element.getAttribute('d'));
    if (element.getAttribute('fill') !== 'none') {
      ctx.fillStyle = element.getAttribute('fill');
      ctx.globalAlpha = Number(element.getAttribute('fill-opacity') ?? 1);
      ctx.fill(path, 'evenodd');
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.globalAlpha = Number(element.getAttribute('stroke-opacity') ?? 1);
    ctx.strokeStyle = element.getAttribute('stroke');
    ctx.lineWidth = Number(element.getAttribute('stroke-width'));
    ctx.stroke(path);
  }
  ctx.restore();
}

export async function exportMap(map, title, dark) {
  const {x: width, y: height} = map.getSize();
  const compact = width < 610;
  const canvas = document.createElement('canvas');
  const scale = Math.min(2, 4096 / Math.max(width,height));
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  const overlay = map.getPane('overlayPane').querySelector('img.leaflet-image-layer');
  if (!overlay) throw new Error('Switch to Illustrated before exporting');
  await overlay.decode();
  map.eachLayer(layer => {
    if (layer.getElement?.() !== overlay) return;
    const bounds = layer.getBounds();
    const start = map.latLngToContainerPoint(bounds.getNorthWest());
    const end = map.latLngToContainerPoint(bounds.getSouthEast());
    ctx.save();
    if (dark) ctx.filter = 'invert(90%) hue-rotate(174deg) saturate(95%) brightness(134%)';
    ctx.drawImage(overlay,start.x,start.y,end.x-start.x,end.y-start.y);
    ctx.restore();
  });
  drawPaths(ctx,map);
  const heat = map.getPane('overlayPane').querySelector('canvas.leaflet-heatmap-layer');
  if (heat) ctx.drawImage(heat,0,0,width,height);
  map.eachLayer(layer => {
    const marker = layer.getElement?.();
    if (!marker?.classList.contains('leaflet-marker-icon')) return;
    const {x,y} = map.latLngToContainerPoint(layer.getLatLng());
    const label = marker.textContent;
    const text = !compact && layer.getTooltip?.()?.options.permanent ? layer.options.title : '';
    drawSymbol(ctx,x,y,label,text,marker.querySelector('span')?.style.backgroundColor || '#007f70');
  });
  const edge = compact ? 12 : 26;
  ctx.save();
  ctx.shadowColor = '#2433391f';
  ctx.shadowBlur = 24;
  pill(ctx,edge,edge,compact ? 194 : 248,compact ? 63 : 84,16,'#102d34');
  ctx.restore();
  caption(ctx,'BUDAPEST   /   HUNGARY',edge+18,edge+(compact?18:24),compact?10:11,700,'#85e8c8');
  caption(ctx,title,edge+17,edge+(compact?42:55),compact?19:25,700,'#ffffff');
  pill(ctx,edge,height-edge-42,181,42,12,'white');
  for (let i=0;i<3;i++) {
    const x = edge+26, y = height-edge-16-5*i;
    ctx.beginPath();
    ctx.moveTo(x-12,y);ctx.lineTo(x,y-6);ctx.lineTo(x+12,y);ctx.lineTo(x,y+6);
    ctx.fillStyle = ['#09524b','#1c9485','#63d2b0'][i];
    ctx.fill();
  }
  caption(ctx,'Leaflet4Vaadin',edge+47,height-edge-20,16,700,'#102d34');
  if (!compact) {
    pill(ctx,width-edge-205,height-edge-33,205,33,9,'#ffffffef');
    caption(ctx,'Illustrated map   /   Sample data',width-edge-102,height-edge-16,12,500,'#35535a','center');
  }
  return canvas;
}
