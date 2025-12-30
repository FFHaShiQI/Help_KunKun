
class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        // --- 游戏状态 ---
        this.gameState = 'INTRO_WAIT'; // 'START' | 'PLAYING'|'INTRO_WAIT'
        this.currentLevelIdx = 0; 
        this.walls = [];
        this.lightSource = { x: 0, y: 0 };
        this.mouse = { x: 0, y: 0 };
        this.particles = [];
        this.bullet = null;

        // --- 拖拽状态 ---
        this.draggedWall = null; // 左键拖拽的对象
        this.rotatingWall = null; // 右键旋转的对象
        this.lastMouse = { x: 0, y: 0 };

        // --- 资源加载 ---
        // 1. 音频
        this.ji = new Audio('assets/audio/ji.MP3');
        this.bgm = new Audio('assets/audio/DreamBGM.mp3');
        this.sfxWin = new Audio('assets/audio/win.mp3');
        this.bgm.loop = true; 

        this.bgm.volume = 0.3; 
        
        this.playerImg = new Image();
        this.playerImg.src = 'assets/images/player.webp';

        this.currentBgImg = new Image();

        this.winVideo = document.createElement('video');
        this.winVideo.src = 'assets/video/win.mp4';

        this.introVideo = document.createElement('video');
        this.introVideo.src = 'assets/video/intro.mp4';

        this.escapeVideo = document.createElement('video');
        this.escapeVideo.src = "assets/video/escape.mp4";

        if (typeof LEVELS !== 'undefined') {
            this.loadLevel(this.currentLevelIdx);
        }
        this.bindInputEvents();
    }

    loadLevel(index) {
        if (typeof LEVELS === 'undefined') return;
        if (index >= LEVELS.length) {
            index = 0;
        }

        const levelData = LEVELS[index];
        // ✨ 切换背景图
        this.currentBgImg.src = levelData.bgImage;
        this.walls = [];
        levelData.walls.forEach(w => {
            this.walls.push(new Wall(w[0], w[1], w[2], w[3], w[4]));
        });

        this.lightSource = { ...levelData.light };
        this.mouse = { ...levelData.mouse };
        this.bullet = null;
        this.draggedWall = null;
        this.rotatingWall = null;
        this.particles = [];

        if(this.gameState=="WIN" || this.gameState === 'ESCAPE'){
            this.gameState = 'IDLE';
        }
        
        if(this.gameState !== 'INTRO_WAIT' && this.gameState !== 'INTRO_PLAYING' && this.gameState !== 'START') {
            this.gameState = 'IDLE';
        }

        // 重置视频状态，防止它在后台继续播
        this.winVideo.pause();
        this.winVideo.currentTime = 0;
        this.escapeVideo.pause();
        this.escapeVideo.currentTime = 0;
    }

    bindInputEvents() {
        const rect = this.canvas.getBoundingClientRect();

        // 禁止右键菜单弹出，否则右键旋转时会弹出浏览器菜单
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        this.canvas.addEventListener('mousedown', (e) => {
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            // 开场逻辑
            if(this.gameState=='INTRO_WAIT'){
                this.gameState = 'INTRO_PLAYING';
                this.introVideo.play();
                return;
            }

            if(this.gameState=='INTRO_PLAYING'){
                this.introVideo.pause();
                this.gameState = 'START';
                return;
            }

            if (this.gameState === 'START') {
                this.gameState = 'IDLE'; //IDLE 状态才能操作
                this.bgm.play(); //尝试播放音乐
                return;
            }

            // 交互逻辑
            if (this.bgm.paused && this.gameState !== 'WIN' && this.gameState !== 'ESCAPE') 
                this.bgm.play();

            if(this.gameState == 'ESCAPE'){
                if(this.escapeVideo.ended){
                    this.currentLevelIdx++;
                    this.loadLevel(this.currentLevelIdx);
                    if(this.bgm.paused) this.bgm.play();
                }
                return;
            }

            // 下一关
            if(this.gameState =='WIN'){
                if(this.winVideo.ended){
                    this.currentLevelIdx = 0;
                    this.gameState = 'START';
                    this.loadLevel(0);
                    if(this.bgm.paused) this.bgm.play();
                }
                return;
            }

            if(this.gameState =='IDLE'){
                // 遍历寻找鼠标点击的墙
                let clickedWall = null;
                this.walls.forEach(wall => {
                    if (wall.type === 'mirror') {
                        const dist = getDistToSegment({x: mx, y: my}, wall.p1, wall.p2);
                        if (dist < 20) { 
                            clickedWall = wall;
                        }
                    }
                });

                if(clickedWall){
                    this.lastMouse = { x: mx, y: my };
                    // 判断鼠标按键
                    if (e.button === 0) {
                        // 左键 (0) -> 拖拽移动
                        this.draggedWall = clickedWall;
                    } else if (e.button === 2) {
                        // 右键 (2) -> 旋转
                        this.rotatingWall = clickedWall;
                    }
                }
            }
        });

        this.canvas.addEventListener('mousemove', (e) => {
            if (this.gameState === 'START' || this.gameState.startsWith('INTRO') || this.gameState === 'WIN' || this.gameState === 'ESCAPE') 
                return;

            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            if(this.gameState =="IDLE"){
                //左键移动
                if (this.draggedWall) {
                    const dx = mx - this.lastMouse.x;
                    const dy = my - this.lastMouse.y;
                    // 预测下一步的位置
                    const nextP1 = { x: this.draggedWall.p1.x + dx, y: this.draggedWall.p1.y + dy };
                    const nextP2 = { x: this.draggedWall.p2.x + dx, y: this.draggedWall.p2.y + dy };
                    //  没撞墙才移动
                    if (!this.checkWallCollision(nextP1, nextP2, this.draggedWall)) {
                        this.draggedWall.p1 = nextP1;
                        this.draggedWall.p2 = nextP2;
                    }

                    this.lastMouse = { x: mx, y: my };
                }
                //右键旋转
                if(this.rotatingWall){
                    const wall = this.rotatingWall;
                    // 计算中心点
                    const cx = (wall.p1.x + wall.p2.x) / 2;
                    const cy = (wall.p1.y + wall.p2.y) / 2;

                    // 计算上一帧鼠标角度 vs 当前帧鼠标角度
                    const anglePrev = Math.atan2(this.lastMouse.y - cy, this.lastMouse.x - cx);
                    const angleCurr = Math.atan2(my - cy, mx - cx);
                    const deltaAngle = angleCurr - anglePrev;

                    // 旋转函数：绕中心点旋转点 p
                    const rotatePoint = (p, center, angle) => {
                        const cos = Math.cos(angle);
                        const sin = Math.sin(angle);
                        const dx = p.x - center.x;
                        const dy = p.y - center.y;
                        return {
                            x: center.x + (dx * cos - dy * sin),
                            y: center.y + (dx * sin + dy * cos)
                        };
                    };
                    // 旋转后的位置
                    const nextP1 = rotatePoint(wall.p1, {x:cx, y:cy}, deltaAngle);
                    const nextP2 = rotatePoint(wall.p2, {x:cx, y:cy}, deltaAngle);

                    //  只有没撞墙才旋转
                    if (!this.checkWallCollision(nextP1, nextP2, wall)) {
                        wall.p1 = nextP1;
                        wall.p2 = nextP2;
                    }

                    this.lastMouse = { x: mx, y: my };
                }
                this.mouse.x = mx;
                this.mouse.y = my;
            }
        });

        window.addEventListener('mouseup', () => {
            this.draggedWall = null;
            this.rotatingWall = null; // 松开鼠标停止旋转
        });

        window.addEventListener('keydown', (e) => {
            if (e.code === 'Space' && this.gameState == 'IDLE') {
                this.fireBullet();
                this.ji.currentTime = 0;
                this.ji.play();
            }
            if(e.code == 'KeyR' && (this.gameState == 'IDLE' || this.gameState == 'SHOOTING')){
                this.loadLevel(this.currentLevelIdx);
            }
        });
    }

    fireBullet() {
        this.gameState = 'SHOOTING';
        const dx = this.mouse.x - this.lightSource.x;
        const dy = this.mouse.y - this.lightSource.y;
        this.bullet = new Bullet(this.lightSource.x, this.lightSource.y, {x: dx, y: dy});
    }

    update() {
        // 清屏
        this.ctx.fillStyle = '#1a1a1a';
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height); // 填充背景色

        if(this.gameState=='INTRO_WAIT'){
            this.drawIntroWait();
        }
        else if(this.gameState == 'INTRO_PLAYING'){
            this.drawIntroVideo();
        }
        else if (this.gameState === 'START') {
            this.drawStartScreen();
        } 
        else if(this.gameState=='ESCAPE'){
            this.drawEscapeVideo();
        }
        else if (this.gameState === 'WIN') {
            this.drawWinVideo();
        } 
        else {
            this.drawGameScene();
            this.updateParticles();

            if (this.gameState === 'SHOOTING') {
                this.updateBulletLogic();
            }
        }
        requestAnimationFrame(this.update.bind(this));
    }

    updateBulletLogic(){
        if(!this.bullet || this.bullet.dead) return;

        const prevX = this.bullet.x;
        const prevY = this.bullet.y;

        this.bullet.update();

        // 边界检查
        if(this.bullet.x<0||this.bullet.x>this.canvas.width||this.bullet.y<0||this.bullet.y>this.canvas.height){
            this.handleMiss();
            return;
        }
        // 碰撞检测
        const rayStart = {x: prevX, y: prevY};
        const rayDir = {x: this.bullet.vx, y: this.bullet.vy};

        let closestHit = null;
        let hitWall = null;
        let minDist = 1.0;

        this.walls.forEach(wall=>{
            if(wall.type == 'target'){
                //怪物目标tiji
                const centerX = (wall.p1.x + wall.p2.x) / 2;
                const centerY = (wall.p1.y + wall.p2.y) / 2;
                const center = {x: centerX,y:centerY};

                //碰撞
                const dist = getDistToSegment(center, rayStart, {x: this.bullet.x, y: this.bullet.y});
                //碰撞半径
                if(dist<45 ){
                    const distToCenter =Math.sqrt((centerX - prevX)**2 + (centerY - prevY)**2);
                    let t = (distToCenter - 45)/this.bullet.speed;
                    if(t<0) t=0;

                    if(t<minDist){
                        minDist=t;
                        hitWall = wall;
                        closestHit = {
                            x:prevX + rayDir.x *t,
                            y:prevY + rayDir.y *t
                        };
                    }
                }
            }else{
                const hit = getIntersection(rayStart,rayDir,wall.p1,wall.p2);
                if (hit && hit.param <= 1.0) {
                    if(hit.param < minDist){ 
                        minDist = hit.param;
                        closestHit = hit;
                        hitWall = wall;
                    }
                }
            }
            
        });

        if(closestHit){
            this.bullet.x = closestHit.x;
            this.bullet.y= closestHit.y;

            for(let i=0; i<8; i++){
                let color = (hitWall.type === 'mirror') ? '#ffffffff' : '#ff0000ff';
                if(hitWall.type === 'target') color = '#ff0000';
                this.particles.push(new Particle(closestHit.x, closestHit.y, color));
            }

            if(hitWall.type=='target'){
                if(this.currentLevelIdx == LEVELS.length - 1){
                    this.gameState = 'WIN';
                    this.bgm.pause();
                    this.winVideo.play();
                }else{
                    this.gameState = 'ESCAPE';
                    this.bgm.pause();
                    this.escapeVideo.play();
                }
            }
            else if(hitWall.type =='mirror'){
                // 反弹
                const wallDx = hitWall.p2.x - hitWall.p1.x;
                const wallDy = hitWall.p2.y - hitWall.p1.y;
                let normal = normalize({ x: -wallDy, y: wallDx });
                
                const currentVel = {x: this.bullet.vx, y: this.bullet.vy};
                const newVel = getReflection(currentVel, normal);
                
                this.bullet.vx = newVel.x;
                this.bullet.vy = newVel.y;
                this.bullet.x += this.bullet.vx * 0.1;
                this.bullet.y += this.bullet.vy * 0.1;
            }else{
                this.handleMiss();
            }
        }
    }

    handleMiss() {
        this.bullet.dead = true;
        setTimeout(() => {
            if(this.gameState === 'SHOOTING') {
                this.gameState = 'IDLE'; 
                this.bullet = null;
            }
        }, 300);
    }

   drawGameScene() {
        // 画背景网格
        this.ctx.strokeStyle = '#333';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        for (let x = 0; x <= this.canvas.width; x += 50) {
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
        }
        this.ctx.stroke();
        
        if (this.currentBgImg.complete) {
            this.ctx.drawImage(this.currentBgImg, 0, 0, this.canvas.width, this.canvas.height);
        }

        // 画墙壁
        this.walls.forEach(wall => {
            //  如果正在拖拽这个墙，给它加个高亮发光效果
            // if (wall === this.draggedWall || wall === this.rotatingWall) {
            //     this.ctx.shadowColor = "white";
            //     this.ctx.shadowBlur = 15;
            // }

            wall.draw(this.ctx);
            this.ctx.shadowBlur = 0; // 画完记得关掉发光
        });

        // 画猎人
        if (this.playerImg.complete)
            this.ctx.drawImage(this.playerImg, this.lightSource.x - 20, this.lightSource.y - 20, 40, 40);

        // 画瞄准线
        if (this.gameState === 'IDLE') {
            this.ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
            this.ctx.setLineDash([5, 5]);
            this.ctx.beginPath();
            this.ctx.moveTo(this.lightSource.x, this.lightSource.y);
            const dir = normalize({ x: this.mouse.x - this.lightSource.x, y: this.mouse.y - this.lightSource.y });
            this.ctx.lineTo(this.lightSource.x + dir.x * 400, this.lightSource.y + dir.y * 400);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }

        this.particles.forEach(p=>p.draw(this.ctx));

        if (this.bullet) this.bullet.draw(this.ctx);

        // UI
        this.ctx.fillStyle = "#fff";
        this.ctx.font = "20px Arial";
        this.ctx.fillText(LEVELS[this.currentLevelIdx].name, 20, 30);
        this.ctx.font = "14px Arial";
        this.ctx.fillStyle = "#aaa";
        this.ctx.fillText("左键拖拽 / 右键旋转 / 按空格射击 / R键重置", 20, 55); 
    }
    //  绘制开始封面
    drawStartScreen() {
        this.ctx.fillStyle = '#ff0000';
        this.ctx.font = 'bold 50px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText("KunKun被可怕的怪物抓走了", this.canvas.width/2, 200);
        this.ctx.fillText("拿上猎枪一起去拯救KunKun吧", this.canvas.width/2, 340);
        this.ctx.font = '20px Arial';
        this.ctx.fillStyle = '#fff';
        this.ctx.fillText("--点击任意处开始游戏--", this.canvas.width/2, 460);
        this.ctx.textAlign = 'start';
    }

    drawWinVideo() {
        this.ctx.drawImage(this.winVideo,0,0,this.canvas.width,this.canvas.height);

        if(this.winVideo.ended){
            this.ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
            this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height);

            this.ctx.fillStyle = "#00ff00";
            this.ctx.textAlign = "center";
            this.ctx.font = "40px Arial";
            this.ctx.fillText("恭喜你成功拯救了KunKun",this.canvas.width/2,this.canvas.height/2);
            this.ctx.font = "30px Arial";
            this.ctx.fillText("--点击任意处重新开始游戏--",this.canvas.width/2,460);

        }
    }

    drawIntroWait(){
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height);

        this.ctx.fillStyle='#fff';
        this.ctx.textAlign = "center";
        this.ctx.font = "bold 50px Arial";
        this.ctx.fillText("Clik It To Watch Story",this.canvas.width/2,this.canvas.height/2);
    }

    drawIntroVideo(){
        this.ctx.drawImage(this.introVideo,0,0,this.canvas.width,this.canvas.height);

        this.ctx.fillStyle="rgba(255, 255, 255, 0.5)";
        this.ctx.font = '50px Arial';
        this.ctx.textAlign = "right";
        this.ctx.fillText("Click to Skip",this.canvas.width-20,this.canvas.height-20);
        this.ctx.textAlign="start";

        if(this.introVideo.ended){
            this.gameState='START';
        }
    }

    drawEscapeVideo(){
        this.ctx.drawImage(this.escapeVideo,0,0,this.canvas.width,this.canvas.height);

        if(this.escapeVideo.ended){
            this.ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
            this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height);

            this.ctx.fillStyle = "#fab427ff";
            this.ctx.textAlign = "center";
            this.ctx.font = "bold 30px Arial";
            this.ctx.fillText("怪物挟持着KunKun逃跑了",this.canvas.width/2,240);
            this.ctx.fillText("我们继续追击吧",this.canvas.width/2,300);
            this.ctx.fillStyle = "#fff";
            this.ctx.font = "20px Arial";
            this.ctx.fillText("--点击任意处进入下一关--",this.canvas.width/2,460);
            this.ctx.textAlign = "start";
        }
    }

    updateParticles(){
        for(let i =this.particles.length - 1; i >= 0; i--){
            const p =this.particles[i];
            p.update();
            if(p.life <= 0){
                this.particles.splice(i,1);
            }
        }
    }

    // ✨ 升级版碰撞检测：修复了平行线无法碰撞的 Bug
    checkWallCollision(newP1, newP2, currentWall) {
        // 1. 构造当前镜子的方向向量
        const dir = { x: newP2.x - newP1.x, y: newP2.y - newP1.y };
        
        // 遍历所有其他的墙
        for (let wall of this.walls) {
            if (wall === currentWall) continue; // 跳过自己
            
            // 检测线条是否交叉
            const hit = getIntersection(newP1, dir, wall.p1, wall.p2);
            if (hit && hit.param >= 0.001 && hit.param <= 0.999) {
                return true; // 真的交叉了 -> 撞！
            }
            // 只要任何一个端点距离对方线条小于 5 像素，就算撞上了
            // 1. 镜子的两个端点，离墙壁太近？
            if (getDistToSegment(newP1, wall.p1, wall.p2) < 5) return true;
            if (getDistToSegment(newP2, wall.p1, wall.p2) < 5) return true;

            // 2. 墙壁的两个端点，离镜子太近？
            if (getDistToSegment(wall.p1, newP1, newP2) < 5) return true;
            if (getDistToSegment(wall.p2, newP1, newP2) < 5) return true;
        }
        return false; // 安全
    }
}
