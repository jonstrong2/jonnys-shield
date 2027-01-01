// Freezing: the painted scenery. Each land is a stack of layers that slide at different speeds.
var Paint = (function () {
var W = 1920, H = 1080, r = rng(11), rr = function (a, b) { return a + r() * (b - a); };
function rng(s){return function(){s=(s*16807)%2147483647;return s/2147483647}}
function cv(w,h){var c=document.createElement('canvas');c.width=w||W;c.height=h||H;return c}
function lg(g,x0,y0,x1,y1,stops){var q=g.createLinearGradient(x0,y0,x1,y1);stops.forEach(function(s){q.addColorStop(s[0],s[1])});return q}
function glowAt(g,x,y,rad,col,mode){g.save();g.globalCompositeOperation=mode||'lighter';var q=g.createRadialGradient(x,y,0,x,y,rad);q.addColorStop(0,col);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-rad,y-rad,rad*2,rad*2);g.restore()}
function path(g,p){g.beginPath();g.moveTo(p[0][0],p[0][1]);for(var i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()}
function fill(g,p,c){path(g,p);g.fillStyle=c;g.fill()}
function speck(g,x,y,w,h,n,cols,s0,s1){for(var i=0;i<n;i++){g.fillStyle=cols[r()*cols.length|0];var s=rr(s0,s1);g.fillRect(x+r()*w,y+r()*h,s,s*rr(.4,1))}}
function ridge(x0,x1,base,peaks,rough){var p=[[x0,base]].concat(peaks,[[x1,base]]);for(var it=0;it<6;it++){var q=[p[0]];for(var i=1;i<p.length;i++){var a=p[i-1],b=p[i];q.push([(a[0]+b[0])/2+rr(-1,1)*(b[0]-a[0])*.08,(a[1]+b[1])/2+rr(-1,1)*rough*(b[0]-a[0])/400]);q.push(b)}p=q}return p}
function mountain(g,base,peaks,top,bot,snow){
  var p=ridge(-40,W+40,base,peaks,60);fill(g,p.concat([[W+40,H],[-40,H]]),lg(g,0,150,0,base,[[0,top],[1,bot]]));
  g.save();path(g,p.concat([[W+40,H],[-40,H]]));g.clip();
  peaks.forEach(function(k){ // gullies and snow running down from each summit
    for(var i=0;i<70;i++){var x=k[0]+rr(-8,8),y=k[1]+rr(0,24),dx=rr(-1.4,1.4),lit=dx<0,len=rr(40,base-k[1]);
      var pts=[[x,y]];for(var s=0;s<len;s+=14){x+=dx*9+rr(-6,6);y+=rr(8,15);pts.push([x,y])}
      g.strokeStyle=snow&&i<42&&y<base-60?(lit?'rgba(190,214,255,'+rr(.18,.55)+')':'rgba(90,120,190,'+rr(.15,.4)+')'):(lit?'rgba(120,150,210,.10)':'rgba(4,8,30,.28)');
      g.lineWidth=rr(2,snow&&i<42?11:7);g.beginPath();pts.forEach(function(q,j){g[j?'lineTo':'moveTo'](q[0],q[1])});g.stroke()}});
  speck(g,0,120,W,base-100,9000,['rgba(255,255,255,.05)','rgba(0,0,30,.10)'],2,5);g.restore();
}
function house(g,x,y,w,h,k){
  var wall=['#4a2a30','#2c3a58','#5a4636','#6a5a58','#38463e'][k%5],roofH=w*rr(.62,.9);
  g.fillStyle=lg(g,x,0,x+w,0,[[0,wall],[1,'#121428']]);g.fillRect(x,y-h,w,h);
  g.fillStyle='rgba(8,8,24,.45)';for(var i=x+5;i<x+w;i+=9)g.fillRect(i,y-h,2,h);
  fill(g,[[x-7,y-h],[x+w/2,y-h-roofH],[x+w+7,y-h]],lg(g,x,y-h-roofH,x+w,y-h,[[0,'#31406a'],[1,'#10132a']]));
  g.strokeStyle='rgba(200,222,255,.75)';g.lineWidth=4;g.beginPath();g.moveTo(x-7,y-h);g.lineTo(x+w/2,y-h-roofH);g.stroke();g.strokeStyle='rgba(120,150,210,.5)';g.lineWidth=2;g.beginPath();g.moveTo(x+w/2,y-h-roofH);g.lineTo(x+w+7,y-h);g.stroke();
  var cols=Math.max(1,w/26|0),rows=Math.max(1,h/30|0);
  for(var a=0;a<cols;a++)for(var b=0;b<=rows;b++){if(r()<.28)continue;var wx=x+(a+.5)*w/cols-5,wy=b===rows?y-h-roofH*.32:y-h+8+b*28;if(b===rows&&a)continue;if(b===rows)wx=x+w/2-5;
    g.fillStyle=r()<.7?'#ffc463':'#ff9a42';g.fillRect(wx,wy,10,13);g.fillStyle='#3a1e14';g.fillRect(wx+4,wy,2,13);g.fillRect(wx,wy+6,10,2);glowAt(g,wx+5,wy+6,24,'rgba(255,150,50,.28)')}
  if(r()<.5){g.fillStyle='#1a1426';g.fillRect(x+w*.72,y-h-roofH*.62,9,26);for(var s=0;s<7;s++)glowAt(g,x+w*.72+s*7,y-h-roofH*.62-s*15,14+s*5,'rgba(110,130,180,.09)','source-over')}
}
function snowLedge(g,x,y,w,h){
  g.save();var p=[[x,y]];for(var i=1;i<=12;i++)p.push([x+w*i/12+rr(-8,8),y+rr(-4,4)]);
  var body=[[x,y+10],[x+w,y+10],[x+w-14,y+h],[x+14,y+h]];fill(g,body,'#232a44');path(g,body);g.clip();
  for(var row=y+10;row<y+h;row+=34)for(var bx=x-40+((row-y)/34%2)*34;bx<x+w;bx+=rr(54,86)){var bw=rr(50,80);g.fillStyle=lg(g,0,row,0,row+32,[[0,['#5a648a','#4a5478','#666c8c'][r()*3|0]],[1,'#1a2038']]);g.beginPath();g.roundRect(bx+2,row+2,bw,30,9);g.fill()}
  speck(g,x,y,w,h,w*2,['rgba(255,255,255,.12)','rgba(0,0,0,.22)'],2,5);g.fillStyle=lg(g,0,y,0,y+h,[[0,'rgba(0,0,0,0)'],[1,'rgba(2,6,24,.75)']]);g.fillRect(x,y,w,h);g.restore();
  fill(g,p.concat([[x+w+12,y+16],[x+w-6,y+28],[x-6,y+26],[x-12,y+14]]),lg(g,0,y-6,0,y+28,[[0,'#f4f8ff'],[.4,'#c4d6fa'],[1,'#5c76b8']]));
  for(var k=x+10;k<x+w;k+=rr(14,34)){var l=rr(8,34);fill(g,[[k-4,y+24],[k+4,y+24],[k,y+24+l]],'rgba(180,215,255,.75)')}
}
function trunk(g,x,base,w,height,col,dark,lit){
  var lean=rr(-30,30),top=base-height;
  fill(g,[[x-w*.62,base],[x-w*.4,base-w*1.6],[x+lean-w*.22,top],[x+lean+w*.22,top],[x+w*.4,base-w*1.6],[x+w*.66,base]],lg(g,x-w/2,0,x+w/2,0,[[0,dark],[.55,col],[.85,lit],[1,col]]));
  if(w>14)for(var i=0;i<height/26;i++){var t=r(),yy=base-t*height*.95,xx=x+lean*t;g.fillStyle='rgba(40,20,34,'+rr(.3,.75)+')';g.beginPath();g.ellipse(xx+rr(-w*.25,w*.25),yy,rr(w*.08,w*.28),rr(1.5,4),0,0,7);g.fill()}
  function branch(bx,by,ang,len,bw,d){var ex=bx+Math.cos(ang)*len,ey=by+Math.sin(ang)*len;g.strokeStyle=d>1?col:dark;g.lineWidth=Math.max(1,bw);g.lineCap='round';g.beginPath();g.moveTo(bx,by);g.quadraticCurveTo((bx+ex)/2+rr(-14,14),(by+ey)/2-rr(0,20),ex,ey);g.stroke();if(d>0){branch(ex,ey,ang+rr(-.8,-.2),len*.68,bw*.6,d-1);branch(ex,ey,ang+rr(.2,.8),len*.68,bw*.6,d-1)}}
  for(var k=0;k<5;k++){var tt=rr(.5,.92);branch(x+lean*tt,base-height*tt,-Math.PI/2+(k%2?1:-1)*rr(.4,1.1),rr(60,140)*w/40+24,w*.22,3)}
}
function leaves(g,x,y,rx,ry,n,cols,s){for(var i=0;i<n;i++){var a=r()*7,d=Math.sqrt(r()),px=x+Math.cos(a)*rx*d,py=y+Math.sin(a)*ry*d;var t=(py-(y-ry))/(2*ry);g.fillStyle=cols[Math.max(0,Math.min(cols.length-1,(t*cols.length+rr(-1.2,1.2))|0))];g.beginPath();g.ellipse(px,py,s*rr(.6,1.4),s*rr(.35,.7),r()*3,0,7);g.fill()}}
function mist(g,y,h,col){g.fillStyle=lg(g,0,y-h,0,y+h,[[0,'rgba(0,0,0,0)'],[.5,col],[1,'rgba(0,0,0,0)']]);g.fillRect(0,y-h,W,h*2)}
function forestLedge(g,x,y,w,h){
  g.fillStyle=lg(g,0,y,0,y+h,[[0,'#5a2a30'],[.25,'#3a1c28'],[1,'#120810']]);g.beginPath();g.roundRect(x,y+4,w,h,18);g.fill();
  for(var i=0;i<w/9;i++){var sx=x+rr(10,w-10),sy=y+rr(26,h-8);g.fillStyle=['#4a2c36','#5c3a40','#2a1420'][r()*3|0];g.beginPath();g.ellipse(sx,sy,rr(5,20),rr(4,11),rr(-.4,.4),0,7);g.fill()}
  for(var k=0;k<w*1.6;k++){var lx=x+r()*w,ly=y+r()*r()*30-6;g.fillStyle=['#c8502c','#e0803a','#8a2428','#a83a2c','#e8a84a'][r()*5|0];g.beginPath();g.ellipse(lx,ly,rr(5,11),rr(2.5,5),rr(-1,1),0,7);g.fill()}
}
function damask(g,x,y,w,h){
  g.fillStyle=lg(g,0,y,0,y+h,[[0,'#3a0710'],[.5,'#8a1a24'],[1,'#6a1018']]);g.fillRect(x,y,w,h);
  for(var j=0;j*70<h;j++)for(var i=0;i*80<w+80;i++){var cx=x+i*80+(j%2)*40,cy=y+j*70+35;g.strokeStyle='rgba(230,160,90,.16)';g.lineWidth=2;for(var p=0;p<6;p++){g.beginPath();g.ellipse(cx+Math.cos(p*1.047)*11,cy+Math.sin(p*1.047)*11,11,5,p*1.047,0,7);g.stroke()}g.fillStyle='rgba(240,180,100,.22)';g.beginPath();g.arc(cx,cy,4,0,7);g.fill();g.fillStyle='rgba(20,0,0,.22)';g.beginPath();g.arc(cx+40,cy+35,6,0,7);g.fill()}
  speck(g,x,y,w,h,(w*h)/260,['rgba(255,200,160,.05)','rgba(0,0,0,.12)'],1,4);
}
function moulding(g,y,h){g.fillStyle=lg(g,0,y,0,y+h,[[0,'#fff3da'],[.3,'#e8d4b0'],[.55,'#8a6c54'],[.7,'#d8c098'],[1,'#5a4034']]);g.fillRect(0,y,W,h)}
function arch(g,cx,top,hw,bot){g.beginPath();g.moveTo(cx-hw,bot);g.lineTo(cx-hw,top+hw);g.arc(cx,top+hw,hw,Math.PI,0);g.lineTo(cx+hw,bot);g.closePath()}
function castleLedge(g,x,y,w,h){
  g.fillStyle=lg(g,0,y,0,y+h,[[0,'#7a3018'],[.3,'#4a1a0e'],[1,'#180602']]);g.fillRect(x,y,w,h);
  for(var i=x;i<x+w;i+=rr(70,130)){g.fillStyle='rgba(0,0,0,.45)';g.fillRect(i,y+20,4,h);for(var k=0;k<7;k++){g.strokeStyle='rgba(220,120,70,'+rr(.08,.22)+')';g.lineWidth=rr(1,3);var yy=y+rr(26,h);g.beginPath();g.moveTo(i+6,yy);g.bezierCurveTo(i+30,yy-6,i+60,yy+7,i+90,yy);g.stroke()}}
  g.fillStyle=lg(g,0,y-8,0,y+24,[[0,'#e0303c'],[.6,'#a8101e'],[1,'#5a040e']]);g.fillRect(x,y-8,w,32);speck(g,x,y-8,w,26,w*1.5,['rgba(255,180,160,.18)','rgba(0,0,0,.2)'],1,3);
  g.fillStyle=lg(g,0,y+20,0,y+30,[[0,'#ffe08a'],[1,'#8a5a14']]);g.fillRect(x,y+20,w,9);
  for(var f=x+4;f<x+w;f+=9){g.fillStyle='#d8a23a';g.fillRect(f,y+29,3,10)}
}
function sky(g,stops,h){g.fillStyle=lg(g,0,0,0,h||H,stops);g.fillRect(0,0,W,H)}
function stars(g,n,h){for(var i=0;i<n;i++){g.fillStyle='rgba(225,238,255,'+rr(.2,.95)+')';var s=r()<.04?3:1.4;g.fillRect(r()*W,r()*h,s,s)}}
function snowPine(g,x,y,s,body,snow){g.fillStyle='#0a0e1c';g.fillRect(x-s*.02,y-s*.1,s*.04,s*.1);for(var k=0;k<7;k++){var ty=y-s+k*s*.12,hw=s*(.06+k*.035),b=ty+s*.22;fill(g,[[x,ty],[x+hw*.5,b-s*.07],[x+hw,b],[x+hw*.35,b-s*.03],[x,b+s*.015],[x-hw*.4,b-s*.035],[x-hw,b],[x-hw*.5,b-s*.07]],body);fill(g,[[x,ty],[x-hw*.5,b-s*.07],[x-hw*.92,b-s*.008],[x-hw*.35,b-s*.08],[x-hw*.1,ty+s*.09]],snow)}}
function icicle(g,x,y,w,l,c0,c1){fill(g,[[x-w,y],[x+w,y],[x+w*.35,y+l*.45],[x+rr(-w,w)*.2,y+l],[x-w*.3,y+l*.5]],lg(g,x-w,0,x+w,0,[[0,c1],[.4,c0],[1,c1]]));g.strokeStyle='rgba(235,255,255,.4)';g.lineWidth=2;g.beginPath();g.moveTo(x-w*.3,y+4);g.lineTo(x,y+l*.9);g.stroke()}
function crystal(g,x,y,h,w,ang,c){g.save();g.translate(x,y);g.rotate(ang);fill(g,[[-w,0],[-w,-h*.75],[0,-h],[0,0]],c[0]);fill(g,[[0,0],[0,-h],[w,-h*.75],[w,0]],c[1]);fill(g,[[-w,-h*.75],[0,-h],[w,-h*.75],[0,-h*.66]],c[2]);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.beginPath();g.moveTo(0,-h*.66);g.lineTo(0,0);g.stroke();g.restore()}
function iceLedge(g,x,y,w,h){
  g.fillStyle=lg(g,0,y,0,y+h,[[0,'#7fe0f4'],[.25,'#2f8cbc'],[1,'#06203c']]);g.beginPath();g.roundRect(x,y+4,w,h,14);g.fill();g.save();g.clip();
  for(var i=0;i<w/14;i++){var px=x+rr(0,w),py=y+rr(12,h);fill(g,[[px,py],[px+rr(20,70),py+rr(-10,20)],[px+rr(0,40),py+rr(30,80)]],r()<.5?'rgba(200,250,255,.22)':'rgba(3,20,50,.3)')}g.restore();
  fill(g,[[x-6,y+2],[x+w+6,y+2],[x+w-4,y+18],[x+4,y+18]],lg(g,0,y,0,y+18,[[0,'#ffffff'],[1,'#a8e8f8']]));
  for(var k=x+12;k<x+w;k+=rr(18,44))icicle(g,k,y+16,rr(4,8),rr(12,42),'#d8fbff','#4aa0c8');
}
function lavaRiver(g,y,h){g.fillStyle=lg(g,0,y,0,y+h,[[0,'#ffd23a'],[.25,'#ff6a10'],[1,'#7a1004']]);g.fillRect(0,y,W,h);for(var i=0;i<420;i++){var py=y+r()*h,d=(py-y)/h;g.fillStyle=r()<.55?'rgba(40,4,0,'+rr(.4,.85)+')':'rgba(255,235,120,'+rr(.4,.9)+')';g.beginPath();g.ellipse(r()*W,py,rr(8,30)+d*50,2+d*8,0,0,7);g.fill()}}
function spire(g,x,base,w,h,c){var p=ridge(x-w,x+w,base,[[x-w*.3,base-h*.6],[x+rr(-20,20),base-h],[x+w*.35,base-h*.55]],40);fill(g,p,c);g.save();path(g,p);g.clip();g.fillStyle=lg(g,0,base-h*.5,0,base,[[0,'rgba(255,90,10,0)'],[1,'rgba(255,110,20,.75)']]);g.fillRect(x-w,base-h,w*2,h);speck(g,x-w,base-h,w*2,h,w*6,['rgba(0,0,0,.35)','rgba(255,120,60,.12)'],3,8);g.restore()}
function ashLedge(g,x,y,w,h){
  var body=[[x,y+6],[x+w,y+6],[x+w-16,y+h],[x+16,y+h]];fill(g,body,lg(g,0,y,0,y+h,[[0,'#3c2422'],[1,'#120606']]));g.save();path(g,body);g.clip();
  speck(g,x,y,w,h,w*2,['rgba(255,190,160,.10)','rgba(0,0,0,.35)'],3,8);
  for(var i=0;i<w/60;i++){var px=x+rr(0,w),py=y+14;g.beginPath();g.moveTo(px,py);while(py<y+h){px+=rr(-24,24);py+=rr(14,30);g.lineTo(px,py)}g.strokeStyle='rgba(255,80,10,.4)';g.lineWidth=9;g.stroke();g.strokeStyle='#ffb02a';g.lineWidth=2.5;g.stroke()}g.restore();
  fill(g,[[x-8,y],[x+w+8,y],[x+w,y+18],[x,y+18]],lg(g,0,y,0,y+18,[[0,'#7a4a40'],[1,'#2a1412']]));g.fillStyle='rgba(255,140,40,.8)';g.fillRect(x,y-1,w,3);
}
function lamp(g,x,y){g.fillStyle='#10101c';g.fillRect(x-4,y-150,8,150);g.fillRect(x-16,y-176,32,30);g.fillStyle='#ffd27a';g.fillRect(x-10,y-172,20,22);fill(g,[[x-22,y-176],[x,y-196],[x+22,y-176]],'#1a1c30');glowAt(g,x,y-160,170,'rgba(255,160,60,.45)');glowAt(g,x,y,120,'rgba(255,170,80,.25)')}

// a 1280x720 sheet painted in 1920x1080 coordinates
function sheet(fn) { var c = cv(1280, 720), g = c.getContext('2d'); g.scale(2 / 3, 2 / 3); fn(g); return c; }
function L(f, fn, extra) { var o = {c: sheet(fn), f: f}; for (var k in extra || {}) o[k] = extra[k]; return o; }
function moon(g, x, y, rad) {
  glowAt(g, x, y, rad * 4.5, 'rgba(140,180,255,.4)'); g.fillStyle = '#f2f6ff'; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  [[-.33, -.28, .26], [.3, .3, .32], [.36, -.38, .14], [-.48, .36, .15]].forEach(function (k) { g.fillStyle = 'rgba(150,170,214,.45)'; g.beginPath(); g.arc(x + k[0] * rad, y + k[1] * rad, k[2] * rad, 0, 7); g.fill(); });
}
function aurora(g) { [[200, '70,255,170', .12, 0], [270, '60,200,255', .09, 2], [160, '180,100,255', .08, 4]].forEach(function (b) { for (var i = 0; i < 480; i++) { var x = i * 4, y = b[0] + Math.sin(x / 260 + b[3]) * 80 + Math.sin(x / 97 + b[3]) * 28, hh = 180 + Math.sin(x / 53 + b[3]) * 60, a = b[2] * (.45 + .55 * Math.abs(Math.sin(x / 31 + b[3] * 3))) * rr(.7, 1); g.fillStyle = lg(g, 0, y - hh, 0, y + 24, [[0, 'rgba(' + b[1] + ',0)'], [.85, 'rgba(' + b[1] + ',' + a + ')'], [1, 'rgba(' + b[1] + ',0)']]); g.fillRect(x, y - hh, 4, hh + 24); } }); }
function pine(g, x, y, s, c) { for (var k = 0; k < 5; k++) fill(g, [[x, y - s + k * s * .15], [x - s * (.1 + k * .05), y - s * .55 + k * s * .14], [x + s * (.1 + k * .05), y - s * .55 + k * s * .14]], c); }

var LANDS = {
  castle: function () { return [
    L(.35, function (g) {
      damask(g, 0, 0, W, H);
      g.fillStyle = lg(g, 0, 0, 0, 130, [[0, '#120604'], [1, '#3a1c10']]); g.fillRect(0, 0, W, 96); for (var b = 0; b < W; b += 240) { g.fillStyle = lg(g, b, 0, b + 60, 0, [[0, '#5a3018'], [1, '#1c0a04']]); g.fillRect(b, 0, 60, 96); } moulding(g, 92, 30);
      [500, 1420].forEach(function (x) {
        arch(g, x, 160, 150, 690); g.fillStyle = '#d8c098'; g.fill(); arch(g, x, 178, 132, 676); g.fillStyle = '#4a3428'; g.fill(); arch(g, x, 190, 120, 668); g.fillStyle = lg(g, 0, 190, 0, 668, [[0, '#06103a'], [.6, '#1c3a86'], [1, '#5a80c8']]); g.fill();
        g.save(); g.clip(); for (var s = 0; s < 80; s++) { g.fillStyle = '#fff'; g.fillRect(x + rr(-120, 120), rr(195, 480), 2, 2); } moon(g, x + 44, 290, 26);
        fill(g, ridge(x - 130, x + 130, 600, [[x - 60, 480], [x + 50, 520]], 50).concat([[x + 130, 680], [x - 130, 680]]), '#0c1a48'); g.restore();
        g.strokeStyle = '#120c10'; g.lineWidth = 7; for (var k = -80; k <= 80; k += 40) { g.beginPath(); g.moveTo(x + k, k ? 205 : 190); g.lineTo(x + k, 668); g.stroke(); } [330, 480, 610].forEach(function (y) { g.beginPath(); g.moveTo(x - 120, y); g.lineTo(x + 120, y); g.stroke(); });
        g.fillStyle = lg(g, 0, 668, 0, 700, [[0, '#f8e8c8'], [1, '#7a5c48']]); g.fillRect(x - 168, 668, 336, 30);
        [-1, 1].forEach(function (d) { for (var f = 0; f < 5; f++) { var bx = x + d * (128 + f * 15); g.fillStyle = lg(g, bx - 10, 0, bx + 12, 0, [[0, '#2a0208'], [.5, '#b0202e'], [1, '#3a040c']]); g.beginPath(); g.moveTo(bx - 10, 168); g.quadraticCurveTo(bx + d * 8, 420, bx - d * f * 7, 520); g.quadraticCurveTo(bx + d * 6, 600, bx, 730); g.lineTo(bx + 18, 730); g.quadraticCurveTo(bx + d * 16, 600, bx - d * f * 7 + 14, 520); g.quadraticCurveTo(bx + d * 24, 420, bx + 10, 168); g.fill(); } g.fillStyle = '#e8b44a'; g.fillRect(x + d * 150 - 34, 512, 68, 12); });
      });
      var tx = 960; g.fillStyle = '#c89a3a'; g.fillRect(tx - 150, 170, 300, 14); fill(g, [[tx - 128, 184], [tx + 128, 184], [tx + 128, 590], [tx, 650], [tx - 128, 590]], '#d8a84a'); fill(g, [[tx - 114, 196], [tx + 114, 196], [tx + 114, 582], [tx, 636], [tx - 114, 582]], lg(g, tx - 114, 0, tx + 114, 0, [[0, '#0a3a4c'], [.5, '#16687a'], [1, '#0a3a4c']]));
      g.strokeStyle = '#f0d890'; g.lineCap = 'round'; for (var a = 0; a < 6; a++) { g.save(); g.translate(tx, 380); g.rotate(a * 1.047); g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -86); g.moveTo(0, -48); g.lineTo(-22, -70); g.moveTo(0, -48); g.lineTo(22, -70); g.stroke(); g.restore(); }
      moulding(g, 690, 26); g.fillStyle = lg(g, 0, 716, 0, 880, [[0, '#d8c4a0'], [1, '#7a6250']]); g.fillRect(0, 716, W, 164);
      for (var p = 20; p < W; p += 190) { g.strokeStyle = 'rgba(255,244,216,.8)'; g.lineWidth = 4; g.strokeRect(p, 736, 160, 122); g.strokeStyle = 'rgba(70,44,30,.55)'; g.strokeRect(p + 5, 741, 160, 122); g.beginPath(); g.moveTo(p + 80, 752); g.lineTo(p + 140, 798); g.lineTo(p + 80, 844); g.lineTo(p + 20, 798); g.closePath(); g.stroke(); }
      g.fillStyle = lg(g, 0, 880, 0, H, [[0, '#3a140c'], [1, '#1c0804']]); g.fillRect(0, 880, W, 200);
    }),
    L(.35, function (g) { g.filter = 'blur(10px)'; [500, 1420].forEach(function (x) { fill(g, [[x - 110, 230], [x + 110, 230], [x + 420, 990], [x + 60, 990]], lg(g, 0, 230, 0, 990, [[0, 'rgba(120,160,255,.2)'], [1, 'rgba(120,160,255,.02)']])); }); }, {add: true, pulse: .15}),
    L(.65, function (g) {
      [180, 780, 1140, 1740].forEach(function (x) { g.fillStyle = lg(g, x - 34, 0, x + 34, 0, [[0, '#6a5244'], [.35, '#fff0d2'], [.7, '#c8ae8a'], [1, '#4a342a']]); g.fillRect(x - 30, 120, 60, 760); g.fillRect(x - 44, 116, 88, 34); g.fillRect(x - 46, 836, 92, 48); [190, 206, 796].forEach(function (y) { g.fillStyle = 'rgba(60,30,20,.6)'; g.fillRect(x - 30, y, 60, 6); });
        g.fillStyle = '#1c1210'; g.fillRect(x - 5, 392, 10, 64); fill(g, [[x - 22, 380], [x + 22, 380], [x + 8, 402], [x - 8, 402]], '#3a2418'); glowAt(g, x, 350, 250, 'rgba(255,140,40,.34)'); [[24, 54, '#ff7a1a'], [15, 38, '#ffc43a'], [7, 20, '#fff6c8']].forEach(function (f) { g.fillStyle = f[2]; g.beginPath(); g.moveTo(x, 380 - f[1] - 10); g.quadraticCurveTo(x + f[0], 360, x, 382); g.quadraticCurveTo(x - f[0], 360, x, 380 - f[1] - 10); g.fill(); }); });
      var x = 960; g.strokeStyle = '#1a100c'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 130); g.stroke(); g.lineWidth = 9; g.beginPath(); g.ellipse(x, 146, 96, 20, 0, 0, 7); g.stroke(); for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283 + .3, cx = x + Math.cos(a) * 96, cy = 146 + Math.sin(a) * 20; g.fillStyle = '#f0e0c0'; g.fillRect(cx - 4, cy - 26, 8, 26); glowAt(g, cx, cy - 32, 36, 'rgba(255,190,90,.9)'); }
    })]; },
  village: function () { return [
    L(0, function (g) { sky(g, [[0, '#03061c'], [.45, '#0b1a4c'], [.65, '#1d3b7c'], [1, '#2a4a80']]); stars(g, 900, 460); moon(g, 1500, 165, 58); }, {still: 1}),
    L(.02, aurora, {add: true, sway: 1}),
    L(.06, function (g) { mountain(g, 650, [[150, 330], [430, 210], [700, 390], [1010, 250], [1330, 380], [1720, 230]], '#3a4e8c', '#1c2c60', true); g.fillStyle = lg(g, 0, 420, 0, 660, [[0, 'rgba(90,130,210,0)'], [1, 'rgba(90,130,210,.45)']]); g.fillRect(0, 420, W, 240); }),
    L(.13, function (g) { mountain(g, 660, [[0, 360], [330, 520], [820, 560], [1250, 520], [1640, 440], [1930, 330]], '#16274a', '#0b1430', false); for (var p = 0; p < 700; p++) { var px = r() * W, edge = Math.min(px, W - px), py = rr(650 - Math.max(40, 230 - edge * .35), 660); pine(g, px, py, rr(18, 40), r() < .5 ? '#0a1a30' : '#0e2238'); } }),
    L(.25, function (g) {
      function tier(cx, y, w, h, rh) { g.fillStyle = '#22182c'; g.fillRect(cx - w / 2, y - h, w, h); fill(g, [[cx - w * .72, y - h + 6], [cx, y - h - rh], [cx + w * .72, y - h + 6]], lg(g, cx - w, 0, cx + w, 0, [[0, '#3a4c7e'], [1, '#141832']])); g.strokeStyle = '#bcd4ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - w * .72, y - h + 6); g.lineTo(cx, y - h - rh); g.stroke(); }
      fill(g, [[720, 662], [830, 590], [1070, 585], [1190, 662]], '#101c34');
      tier(950, 600, 190, 50, 60); tier(950, 552, 120, 50, 60); tier(950, 505, 66, 46, 90); g.fillStyle = '#bcd4ff'; g.fillRect(948, 345, 4, 40); g.fillRect(938, 356, 24, 4);
      [[885, 565], [925, 565], [965, 565], [1005, 565], [935, 518], [965, 518]].forEach(function (w) { g.fillStyle = '#ffc463'; g.fillRect(w[0] - 6, w[1], 12, 20); glowAt(g, w[0], w[1] + 10, 34, 'rgba(255,150,50,.35)'); });
      [[664, 30, 0], [636, 70, 0], [668, 0, 1]].forEach(function (row, n) { var x = 130 + row[1]; while (x < 1790) { var w = rr(46, 86); if (!(n < 2 && x > 850 && x < 1040)) house(g, x, row[0] - (n === 1 ? rr(0, 26) : 0), w, rr(34, 66), r() * 9 | 0); x += w + rr(4, n === 1 ? 70 : 14); } });
      g.fillStyle = '#171a2c'; g.fillRect(0, 662, W, 26); speck(g, 0, 662, W, 26, 1100, ['#262c46', '#0c0e1c', '#30385a'], 5, 14);
      var src = cv(); src.getContext('2d').drawImage(g.canvas, 0, 0, W, H); var top = 688;
      g.fillStyle = '#071233'; g.fillRect(0, top, W, H - top);
      for (var y = 0; y < H - top; y += 3) { var wob = Math.sin(y * .21) * (2 + y * .045) + Math.sin(y * .057) * (3 + y * .05) + rr(-2, 2); g.globalAlpha = Math.max(.12, .82 - y / 380); g.drawImage(src, 0, top - y * 1.35 - 6, W, 4, wob, top + y, W, 3); }
      g.globalAlpha = 1; g.fillStyle = lg(g, 0, top, 0, H, [[0, 'rgba(10,30,80,.25)'], [1, 'rgba(3,8,28,.85)']]); g.fillRect(0, top, W, H - top);
      for (var q = 0; q < 620; q++) { var yy = top + 4 + r() * r() * 330, d = (yy - top) / 330; g.fillStyle = 'rgba(150,190,255,' + rr(.05, .3) * (1 - d * .5) + ')'; g.fillRect(r() * W, yy, rr(10, 50) + d * 90, 1.5 + d * 2); }
    })]; },
  peaks: function () { return [
    L(0, function (g) { sky(g, [[0, '#02031a'], [.45, '#0a1446'], [.75, '#1c3672'], [1, '#3c5c9c']], 800); stars(g, 1400, 560); moon(g, 430, 230, 105); }, {still: 1}),
    L(.02, aurora, {add: true, sway: 1}),
    L(.06, function (g) { mountain(g, 760, [[120, 470], [520, 380], [880, 250], [1240, 430], [1560, 290], [1860, 440]], '#2c3c74', '#16204a', true); mist(g, 690, 150, 'rgba(110,150,225,.4)'); }),
    L(.14, function (g) { mountain(g, 860, [[60, 560], [340, 470], [700, 650], [1150, 590], [1420, 690], [1700, 520]], '#162248', '#0a102a', true); mist(g, 800, 110, 'rgba(110,150,225,.38)'); }),
    L(.28, function (g) { for (var i = 0; i < 130; i++) snowPine(g, rr(60, W - 60), rr(830, 880), rr(60, 130), '#0c1734', '#5a78b4'); g.fillStyle = '#0c1734'; g.fillRect(0, 868, W, 220); mist(g, 870, 90, 'rgba(130,170,235,.35)'); }),
    L(.55, function (g) { for (var j = 0; j < 12; j++) { var x = j < 6 ? rr(110, 520) : rr(1400, 1810); snowPine(g, x, rr(900, 950), rr(210, 430), '#0a1a2a', '#cfe0fc'); } })]; },
  cave: function () {
    function rings(list) { return function (g) { list.forEach(function (n) {
      var R2 = [[.34, 'rgba(70,160,200,.55)', 'rgba(150,230,250,.35)'], [.56, 'rgba(24,90,132,.8)', 'rgba(90,190,230,.3)'], [.8, 'rgba(12,52,90,.93)', 'rgba(60,150,200,.26)'], [1.08, 'rgba(5,24,50,.98)', 'rgba(40,110,170,.22)']][n];
      var cx = W * .5, cy = 500, rx = W * R2[0] * .62, ry = H * R2[0] * .6, pts = []; for (var a = 0; a < 40; a++) { var tt = a / 40 * 6.283, k = rr(.82, 1.14); pts.push([cx + Math.cos(tt) * rx * k, cy + Math.sin(tt) * ry * k]); }
      g.beginPath(); g.rect(-400, -400, W + 800, H + 800); g.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < 40; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); g.fillStyle = R2[1]; g.fill('evenodd');
      for (var f = 0; f < 40; f++) { var p = pts[f], p2 = pts[(f + 1) % 40], o = 1 + rr(.12, .4); fill(g, [p, p2, [cx + (p[0] - cx) * o, cy + (p[1] - cy) * o]], r() < .5 ? R2[2] : 'rgba(2,10,30,.22)'); }
      for (var s = 0; s < 18; s++) { var ix = rr(0, W), top = cy - ry * Math.sqrt(Math.max(0, 1 - Math.pow((ix - cx) / rx, 2))); icicle(g, ix, Math.max(-10, top - 20), rr(8, 26) * (n * .35 + .6), rr(40, 170), 'rgba(190,245,255,.8)', 'rgba(40,120,180,.6)'); }
    }); }; }
    return [
      L(0, function (g) { var q = g.createRadialGradient(W * .5, 480, 40, W * .5, 500, 1150); [[0, '#d8ffff'], [.12, '#6fd8f0'], [.35, '#1c6c9c'], [.7, '#0a2a50'], [1, '#03091c']].forEach(function (s) { q.addColorStop(s[0], s[1]); }); g.fillStyle = q; g.fillRect(0, 0, W, H); }, {still: 1}),
      L(.07, rings([0, 1])), L(.18, rings([2])),
      L(.36, function (g) { rings([3])(g); for (var i = 0; i < 34; i++) icicle(g, rr(40, W - 40), -6, rr(12, 40), rr(60, 240), '#a8ecfc', '#14466e'); mist(g, 760, 120, 'rgba(90,190,230,.22)'); }),
      L(.6, function (g) { [[300, 930, 1], [1620, 940, 1], [620, 880, .5], [1330, 880, .55]].forEach(function (c) { var x = c[0], y = c[1], s = c[2], col = c[0] < 960 ? ['#3fc8e8', '#1c6ea8', '#d8ffff'] : ['#8a86f0', '#4a44a8', '#ecdcff']; glowAt(g, x, y - 130 * s, 300 * s, 'rgba(90,200,255,.38)'); [[-90, 190, 30, -.42], [70, 230, 34, .3], [-20, 330, 46, -.07], [130, 140, 26, .62], [-150, 110, 22, -.75]].forEach(function (k) { crystal(g, x + k[0] * s, y, k[1] * s, k[2] * s, k[3], col); }); }); g.fillStyle = '#08243e'; g.fillRect(0, 935, W, 150); })]; },
  forest: function () { return [
    L(0, function (g) { sky(g, [[0, '#8a5a66'], [.35, '#d9a184'], [.62, '#f0d2d6'], [1, '#6a5a86']]); glowAt(g, 1120, 260, 720, 'rgba(255,225,180,.6)'); for (var i = 0; i < 60; i++) leaves(g, rr(0, W), rr(60, 430), rr(80, 170), rr(60, 120), 420, ['rgba(255,214,150,.55)', 'rgba(240,170,110,.5)', 'rgba(196,124,110,.45)'], 5); }, {still: 1}),
    L(.1, function (g) { for (var a = 0; a < 46; a++) trunk(g, rr(120, W - 120), 790, rr(5, 11), rr(330, 640), 'rgba(190,150,176,.55)', 'rgba(140,108,150,.55)', 'rgba(255,226,220,.6)'); mist(g, 700, 170, 'rgba(208,190,232,.75)'); g.fillStyle = lg(g, 0, 760, 0, 900, [[0, 'rgba(140,120,170,0)'], [1, '#5a4a72']]); g.fillRect(0, 760, W, 320); }),
    L(.25, function (g) { for (var b = 0; b < 24; b++) { var x = rr(160, W - 160); if (x > 760 && x < 1200 && r() < .6) continue; trunk(g, x, 840, rr(13, 22), rr(560, 900), '#9c7488', '#5a3a5a', '#e8c4bc'); } for (var c = 0; c < 30; c++) leaves(g, rr(160, W - 160), rr(0, 250), rr(90, 160), rr(50, 110), 380, ['#ffd27a', '#f0a044', '#c8642c', '#8a3426'], 7); mist(g, 790, 130, 'rgba(150,130,190,.6)'); g.fillStyle = lg(g, 0, 800, 0, 920, [[0, 'rgba(90,50,80,0)'], [1, '#3a1c30']]); g.fillRect(0, 800, W, 280); }),
    L(.05, function (g) { g.filter = 'blur(9px)'; [[1000, 60, -.42], [1130, 110, -.3], [1250, 50, -.2], [900, 40, -.55], [1390, 90, -.34], [760, 34, -.5], [1560, 46, -.46]].forEach(function (s) { var x = s[0], w = s[1], dx = s[2] * 1000; fill(g, [[x, -40], [x + w * .5, -40], [x + dx + w * 1.7, 930], [x + dx, 930]], lg(g, 0, 0, 0, 930, [[0, 'rgba(255,226,160,.42)'], [.7, 'rgba(255,200,150,.14)'], [1, 'rgba(255,190,140,0)']])); }); }, {add: true, pulse: .3}),
    L(.55, function (g) {
      [[120, 50], [430, 34], [1480, 56], [1800, 40]].forEach(function (k) { trunk(g, k[0], 930, k[1], 1150, '#8a6072', '#321a34', '#f0bca0'); });
      for (var d = 0; d < 16; d++) { var lx = d < 8 ? rr(100, 480) : rr(1450, 1820); leaves(g, lx, rr(-20, 230), rr(90, 150), rr(70, 140), 520, ['#c8642c', '#983a24', '#6a1e24', '#3a0e20'], 10); }
      for (var f = 0; f < 130; f++) { var fx = r() < .5 ? rr(20, 500) : rr(1420, 1900), fy = rr(880, 960), fh = rr(60, 190); g.strokeStyle = ['#5a1a2c', '#7a2430', '#a03a34'][r() * 3 | 0]; g.lineWidth = 3; g.beginPath(); g.moveTo(fx, fy); g.quadraticCurveTo(fx + rr(-10, 10), fy - fh / 2, fx + rr(-24, 24), fy - fh); g.stroke(); leaves(g, fx, fy - fh * .6, 14, fh * .42, 22, ['#d0603c', '#a8343a', '#5a1a2c'], 6); }
    })]; },
  fire: function () { return [
    L(0, function (g) {
      sky(g, [[0, '#0a0104'], [.3, '#3a0608'], [.6, '#a82408'], [.78, '#ff7a1a']], 900);
      for (var i = 0; i < 140; i++) { var x = r() * W, y = rr(0, 420); for (var k = 0; k < 5; k++) glowAt(g, x + rr(-90, 90), y + rr(-20, 20), rr(40, 110), 'rgba(18,2,4,' + rr(.1, .3) + ')', 'source-over'); }
      g.lineCap = 'round'; [[300, 60], [1660, 30], [1080, 0]].forEach(function (b) { var x = b[0], y = b[1]; g.beginPath(); g.moveTo(x, y); while (y < 330) { x += rr(-60, 60); y += rr(30, 60); g.lineTo(x, y); } g.strokeStyle = 'rgba(255,120,40,.35)'; g.lineWidth = 12; g.stroke(); g.strokeStyle = '#ffe6a0'; g.lineWidth = 3; g.stroke(); });
    }, {still: 1}),
    L(.06, function (g) {
      var v = ridge(380, 1540, 830, [[820, 300], [900, 345], [960, 310], [1020, 350], [1100, 295]], 45); glowAt(g, 960, 300, 420, 'rgba(255,130,20,.75)'); fill(g, v, lg(g, 0, 300, 0, 800, [[0, '#2c0a0a'], [1, '#160406']]));
      g.save(); path(g, v); g.clip(); for (var f = 0; f < 16; f++) { var lx = rr(830, 1090), ly = 320; g.beginPath(); g.moveTo(lx, ly); var dx = (lx - 960) / 60; while (ly < 780) { lx += dx * 6 + rr(-18, 18); ly += rr(24, 50); g.lineTo(lx, ly); } g.strokeStyle = 'rgba(255,90,10,.4)'; g.lineWidth = rr(6, 14); g.stroke(); g.strokeStyle = '#e89a2a'; g.lineWidth = 2; g.stroke(); } g.restore(); mist(g, 720, 110, 'rgba(255,90,20,.35)');
    }),
    L(.16, function (g) { for (var a = 0; a < 16; a++) spire(g, rr(100, W - 100), 815, rr(40, 90), rr(120, 300), '#2a0a0c'); }),
    L(.3, function (g) { lavaRiver(g, 800, 280); mist(g, 820, 80, 'rgba(255,130,30,.35)'); }),
    L(.55, function (g) { [[210, 960, 150, 620], [500, 920, 80, 340], [1720, 960, 160, 660], [1450, 915, 85, 300]].forEach(function (p) { spire(g, p[0], p[1], p[2], p[3], '#140408'); }); })]; }
};

var cache = {};
function land(id) {
  if (cache.id !== id) { r = rng({castle: 47, village: 11, peaks: 61, cave: 83, forest: 23, fire: 97}[id]); cache = {id: id, layers: LANDS[id]()}; }
  return cache.layers;
}

// ---------- the fronts of the platforms ----------
var LEDGE = {castle: castleLedge, village: snowLedge, peaks: snowLedge, cave: iceLedge, forest: forestLedge, fire: ashLedge};
function ledge(id, h) {
  r = rng(5 + id.length * 31 + h);
  var c = cv(512, h > 128 ? 256 : 128), g = c.getContext('2d');
  LEDGE[id](g, -70, 12, 652, h > 128 ? 244 : 54);
  if (id === 'fire') { glowAt(g, 256, 12, 90, 'rgba(255,150,40,.4)'); g.fillStyle = '#ffd23a'; g.fillRect(0, 10, 512, 5); }
  return c;
}
// ---------- standing cut-outs for the reindeer road and the platforms ----------
function sprite(id, n) {
  r = rng(300 + n * 53 + id.length * 7);
  var c = cv(384, 768), g = c.getContext('2d');
  if (id === 'forest') { trunk(g, 192, 768, 34 + n * 6, 640, '#9c7488', '#4a2a48', '#f0ccc0'); for (var i = 0; i < 9; i++) leaves(g, rr(90, 294), rr(80, 260), rr(60, 90), rr(45, 70), 260, ['#ffd27a', '#f0a044', '#c8642c', '#8a3426'], 7); for (var k = 0; k < 14; k++) leaves(g, rr(60, 320), rr(720, 750), 30, 22, 30, ['#d0603c', '#a8343a', '#5a1a2c'], 7); }
  else if (id === 'peaks') snowPine(g, 192, 768, 560 + n * 90, '#0f2438', '#dceaff');
  else if (id === 'cave') { var col = n % 2 ? ['#8a86f0', '#4a44a8', '#ecdcff'] : ['#3fc8e8', '#1c6ea8', '#d8ffff']; glowAt(g, 192, 600, 190, 'rgba(90,200,255,.45)'); [[-80, 300, 38, -.3], [75, 360, 42, .25], [0, 560 + n * 60, 62, -.04], [120, 200, 30, .55], [-130, 170, 28, -.6]].forEach(function (k) { crystal(g, 192 + k[0] * .9, 768, k[1], k[2], k[3], col); }); }
  else if (id === 'fire') { spire(g, 192, 768, 120 + n * 20, 520 + n * 90, '#1e070a'); glowAt(g, 192, 740, 180, 'rgba(255,120,20,.7)'); }
  else if (id === 'village') { g.save(); g.translate(192, 768); g.scale(3.3, 3.3); house(g, -45, 0, 90, 74, n); g.restore(); }
  else { g.fillStyle = lg(g, 140, 0, 244, 0, [[0, '#6a5244'], [.35, '#fff0d2'], [.7, '#c8ae8a'], [1, '#4a342a']]); g.fillRect(150, 90, 84, 660); g.fillRect(126, 80, 132, 52); g.fillRect(122, 718, 140, 50); glowAt(g, 192, 300, 170, 'rgba(255,140,40,.55)'); g.fillStyle = '#1c1210'; g.fillRect(184, 330, 16, 90); [[36, 84, '#ff7a1a'], [22, 58, '#ffc43a'], [10, 30, '#fff6c8']].forEach(function (f) { g.fillStyle = f[2]; g.beginPath(); g.moveTo(192, 318 - f[1]); g.quadraticCurveTo(192 + f[0], 296, 192, 332); g.quadraticCurveTo(192 - f[0], 296, 192, 318 - f[1]); g.fill(); }); }
  return c;
}
function lampPost() { var c = cv(256, 384), g = c.getContext('2d'); lamp(g, 128, 380); return c; }
// the castle gallery wall for the reindeer road
function wall() {
  r = rng(9); var c = cv(1024, 768), g = c.getContext('2d');
  damask(g, 0, 0, 1024, 560); moulding(g, 0, 24);
  arch(g, 512, 90, 190, 540); g.fillStyle = '#e8d0a8'; g.fill(); arch(g, 512, 114, 166, 524); g.fillStyle = lg(g, 0, 114, 0, 524, [[0, '#06103a'], [1, '#5a80c8']]); g.fill(); moon(g, 560, 220, 32);
  g.strokeStyle = '#120c10'; g.lineWidth = 12; for (var k = -110; k <= 110; k += 55) { g.beginPath(); g.moveTo(512 + k, k ? 150 : 116); g.lineTo(512 + k, 524); g.stroke(); } [280, 420].forEach(function (y) { g.beginPath(); g.moveTo(346, y); g.lineTo(678, y); g.stroke(); });
  [-1, 1].forEach(function (d) { for (var f = 0; f < 5; f++) { var x = 512 + d * (190 + f * 18); g.fillStyle = lg(g, x - 12, 0, x + 12, 0, [[0, '#2a0208'], [.5, '#b0202e'], [1, '#3a040c']]); g.fillRect(x - 11, 96, 22, 464); } });
  g.fillStyle = lg(g, 0, 560, 0, 768, [[0, '#e0cca8'], [1, '#6a5242']]); g.fillRect(0, 560, 1024, 208); moulding(g, 548, 30);
  g.lineWidth = 6; for (var p = 16; p < 1024; p += 252) { g.strokeStyle = 'rgba(255,244,216,.8)'; g.strokeRect(p, 596, 220, 140); g.strokeStyle = 'rgba(70,44,30,.55)'; g.strokeRect(p + 8, 604, 220, 140); }
  return c;
}
return {land: land, ledge: ledge, sprite: sprite, lampPost: lampPost, wall: wall};
})();
