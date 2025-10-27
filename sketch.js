let objs = [];
let colors = ['#f71735', '#f7d002', '#1A53C0', '#232323'];
let cnv; // 畫布參考，用於置中
let menuDiv; // 側邊選單 DOM 參考
let iframeOverlay; // 新增：iframe 覆蓋層參考
let iframeEl; // 新增：iframe 元素參考

function setup() {
    cnv = createCanvas(800, 600); // 固定 800x600
    cnv.position((windowWidth - width) / 2, (windowHeight - height) / 2); // 置中畫布
    if (cnv && cnv.elt) {
        cnv.elt.style.zIndex = '1000'; // 確保畫布不蓋過選單
    }

    rectMode(CENTER);
    objs.push(new DynamicShape());

    // 建立隱藏式側邊選單
    menuDiv = createDiv(`
        <div class="side-menu">
            <div class="menu-item">第一單元作品</div>
            <div class="menu-item">第一單元講義</div>
            <div class="menu-item">測驗系統</div>
            <div class="menu-item">回到首頁</div>
        </div>
    `);
    menuDiv.elt.style.position = 'fixed';
    menuDiv.elt.style.top = '0';
    menuDiv.elt.style.left = '-260px'; // 初始隱藏於左側
    menuDiv.elt.style.width = '260px';
    menuDiv.elt.style.height = '100vh';
    menuDiv.elt.style.background = 'rgba(30,30,30,0.95)';
    menuDiv.elt.style.color = '#fff';
    menuDiv.elt.style.padding = '24px';
    menuDiv.elt.style.boxSizing = 'border-box';
    menuDiv.elt.style.zIndex = '1001'; // 比畫布高
    menuDiv.elt.style.pointerEvents = 'auto';
    menuDiv.elt.style.transition = 'left 0.35s ease';
    menuDiv.elt.style.fontFamily = 'sans-serif';

    // 選單文字樣式 32px
    Array.from(menuDiv.elt.querySelectorAll('.menu-item')).forEach(it => {
        it.style.fontSize = '32px';
        it.style.padding = '12px 0';
        it.style.cursor = 'pointer';
        // 可加上 hover 樣式或點擊動作
    });

    // 新增：建立 iframe 覆蓋層（預設隱藏）
    iframeOverlay = createDiv(`
      <div class="overlay-bg">
        <div class="iframe-wrap">
          <button class="iframe-close" aria-label="關閉">✕</button>
          <iframe class="content-iframe" src="" frameborder="0" allowfullscreen></iframe>
        </div>
      </div>
    `);
    // overlay 佔滿整個視窗，並置中內部 modal
    Object.assign(iframeOverlay.elt.style, {
      position: 'fixed',
      top: '0',
      left: '0',
      width: '100vw',
      height: '100vh',
      display: 'none',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(0,0,0,0.45)',
      zIndex: '10002',
      padding: '20px',
      boxSizing: 'border-box'
    });

    const wrap = iframeOverlay.elt.querySelector('.iframe-wrap');
    Object.assign(wrap.style, {
      width: '80vw',
      height: '80vh',
      maxWidth: '1200px',
      maxHeight: '900px',
      background: '#fff',
      borderRadius: '8px',
      boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column'
    });

    iframeEl = wrap.querySelector('.content-iframe');
    Object.assign(iframeEl.style, { width: '100%', height: '100%', border: '0' });

    const closeBtn = wrap.querySelector('.iframe-close');
    Object.assign(closeBtn.style, {
      position: 'absolute',
      top: '8px',
      right: '8px',
      zIndex: '10',
      background: 'transparent',
      border: 'none',
      color: '#333',
      fontSize: '24px',
      cursor: 'pointer'
    });
    closeBtn.addEventListener('click', hideIframe);

    // 點擊 overlay 背景可關閉；點擊 modal 內部不會關閉
    iframeOverlay.elt.addEventListener('click', (e) => {
      if (e.target === iframeOverlay.elt) hideIframe();
    });
    wrap.addEventListener('click', (e) => e.stopPropagation());

    // 新增：使選單項目可點擊並支援鍵盤 (Enter / Space)
    (function enableMenuActions() {
        const items = Array.from(menuDiv.elt.querySelectorAll('.menu-item'));
        items.forEach((it, idx) => {
            it.tabIndex = 0;
            it.setAttribute('role', 'button');
            it.style.transition = 'background 0.15s';
            it.addEventListener('mouseenter', () => it.style.background = 'rgba(255,255,255,0.06)');
            it.addEventListener('mouseleave', () => it.style.background = 'transparent');
            it.addEventListener('focus', () => it.style.background = 'rgba(255,255,255,0.08)');
            it.addEventListener('blur', () => it.style.background = 'transparent');

            it.addEventListener('click', () => {
                switch (idx) {
                    case 0:
                        // 第一單元作品（保留原行為或改成其他）
                        // ...existing code...
                        break;
                    case 1:
                        // 第一單元講義：在 iframe 內顯示 HackMD 頁面
                        showIframe('https://hackmd.io/@xin28888888/S1xL8QAixe');
                        break;
                    case 2:
                        // 測驗系統
                        window.location.href = 'quiz.html';
                        break;
                    case 3:
                        // 回到首頁
                        window.location.href = 'index.html';
                        break;
                }
            });

            it.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    it.click();
                }
            });
        });
    })();

    // 偵測滑鼠位置以控制選單顯示
    window.addEventListener('mousemove', (e) => {
        let rect = cnv && cnv.elt ? cnv.elt.getBoundingClientRect() : null;
        let inCanvasLeft100 = false;
        if (rect) {
            inCanvasLeft100 = (e.clientX >= rect.left && e.clientX <= rect.left + 100 && e.clientY >= rect.top && e.clientY <= rect.bottom);
        } else {
            inCanvasLeft100 = e.clientX <= 100; // fallback
        }
        let menuRect = menuDiv.elt.getBoundingClientRect();
        let inMenu = (e.clientX >= menuRect.left && e.clientX <= menuRect.right && e.clientY >= menuRect.top && e.clientY <= menuRect.bottom);

        if (inCanvasLeft100 || inMenu) {
            menuDiv.elt.style.left = '0px';
        } else {
            menuDiv.elt.style.left = '-260px';
        }
    });

    // 補強：選單本身的 mouseenter / mouseleave
    menuDiv.elt.addEventListener('mouseenter', () => menuDiv.elt.style.left = '0px');
    menuDiv.elt.addEventListener('mouseleave', () => menuDiv.elt.style.left = '-260px');
}

function draw() {
    background(255);
    for (let i of objs) {
        i.run();
    }

    if (frameCount % int(random([15, 30])) == 0) {
        let addNum = int(random(1, 30));
        for (let i = 0; i < addNum; i++) {
            objs.push(new DynamicShape());
        }
    }
    for (let i = objs.length - 1; i >= 0; i--) {
        if (objs[i].isDead) {
            objs.splice(i, 1);
        }
    }
}

function easeInOutExpo(x) {
    return x === 0 ? 0 :
        x === 1 ?
        1 :
        x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 :
        (2 - Math.pow(2, -20 * x + 10)) / 2;
}

class DynamicShape {
    constructor() {
        this.x = random(0.3, 0.7) * width;
        this.y = random(0.3, 0.7) * height;
        this.reductionRatio = 1;
        this.shapeType = int(random(4));
        this.animationType = 0;
        this.maxActionPoints = int(random(2, 5));
        this.actionPoints = this.maxActionPoints;
        this.elapsedT = 0;
        this.size = 0;
        this.sizeMax = width * random(0.01, 0.05);
        this.fromSize = 0;
        this.fromX = this.x;
        this.fromY = this.y;
        this.init();
        this.isDead = false;
        this.clr = random(colors);
        this.changeShape = true;
        this.ang = int(random(2)) * PI * 0.25;
        this.lineSW = 0;
    }

    show() {
        push();
        translate(this.x, this.y);
        if (this.animationType == 1) scale(1, this.reductionRatio);
        if (this.animationType == 2) scale(this.reductionRatio, 1);
        fill(this.clr);
        stroke(this.clr);
        strokeWeight(this.size * 0.05);
        if (this.shapeType == 0) {
            noStroke();
            circle(0, 0, this.size);
        } else if (this.shapeType == 1) {
            noFill();
            circle(0, 0, this.size);
        } else if (this.shapeType == 2) {
            noStroke();
            rect(0, 0, this.size, this.size);
        } else if (this.shapeType == 3) {
            noFill();
            rect(0, 0, this.size * 0.9, this.size * 0.9);
        } else if (this.shapeType == 4) {
            line(0, -this.size * 0.45, 0, this.size * 0.45);
            line(-this.size * 0.45, 0, this.size * 0.45, 0);
        }
        pop();
        strokeWeight(this.lineSW);
        stroke(this.clr);
        line(this.x, this.y, this.fromX, this.fromY);
    }

    move() {
        let n = easeInOutExpo(norm(this.elapsedT, 0, this.duration));
        if (0 < this.elapsedT && this.elapsedT < this.duration) {
            if (this.actionPoints == this.maxActionPoints) {
                this.size = lerp(0, this.sizeMax, n);
            } else if (this.actionPoints > 0) {
                if (this.animationType == 0) {
                    this.size = lerp(this.fromSize, this.toSize, n);
                } else if (this.animationType == 1) {
                    this.x = lerp(this.fromX, this.toX, n);
                    this.lineSW = lerp(0, this.size / 5, sin(n * PI));
                } else if (this.animationType == 2) {
                    this.y = lerp(this.fromY, this.toY, n);
                    this.lineSW = lerp(0, this.size / 5, sin(n * PI));
                } else if (this.animationType == 3) {
                    if (this.changeShape == true) {
                        this.shapeType = int(random(5));
                        this.changeShape = false;
                    }
                }
                this.reductionRatio = lerp(1, 0.3, sin(n * PI));
            } else {
                this.size = lerp(this.fromSize, 0, n);
            }
        }

        this.elapsedT++;
        if (this.elapsedT > this.duration) {
            this.actionPoints--;
            this.init();
        }
        if (this.actionPoints < 0) {
            this.isDead = true;
        }
    }

    run() {
        this.show();
        this.move();
    }

    init() {
        this.elapsedT = 0;
        this.fromSize = this.size;
        this.toSize = this.sizeMax * random(0.5, 1.5);

        this.duration = int(random(20, 50));
        this.animationType = int(random(3));

        this.fromX = this.x;
        this.fromY = this.y;
        this.toX = this.fromX + (width / 10) * random([-1, 1]) * int(random(1, 4));
        this.toY = this.fromY + (height / 10) * random([-1, 1]) * int(random(1, 4));

        this.changeShape = true;
    }
}

// 新增：顯示 / 隱藏 iframe 的輔助函式
function showIframe(url) {
    if (!iframeOverlay || !iframeEl) return;
    iframeEl.src = url;
    iframeOverlay.elt.style.display = 'block';
    iframeOverlay.elt.style.zIndex = '10002';
}

function hideIframe() {
    if (!iframeOverlay || !iframeEl) return;
    iframeEl.src = '';
    iframeOverlay.elt.style.display = 'none';
}

// 新增：顯示 HTML 內容於 iframe 的輔助函式
function showIframeHTML(html) {
    if (!iframeOverlay || !iframeEl) return;
    // 若瀏覽器支援 srcdoc，使用 srcdoc，否則使用 data URL fallback
    if ('srcdoc' in iframeEl) {
        iframeEl.srcdoc = html;
    } else {
        iframeEl.src = 'data:text/html;charset=utf-8,' + encodeURIComponent(html);
    }
    iframeOverlay.elt.style.display = 'block';
    iframeOverlay.elt.style.zIndex = '10002';
}

// 視窗大小變動時重新置中畫布
function windowResized() {
    if (cnv) {
        cnv.position((windowWidth - width) / 2, (windowHeight - height) / 2);
    }
}