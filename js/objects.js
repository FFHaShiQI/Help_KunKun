// js/objects.js

const monsterImg = new Image();
const kunkunImage = new Image();
monsterImg.src = 'assets/images/bulb.gif';
kunkunImage.src = 'assets/images/kunkun.png';

class Wall {
    constructor(x1, y1, x2, y2, type) {
        this.p1 = { x: x1, y: y1 };
        this.p2 = { x: x2, y: y2 };
        this.type = type;

        // 动画状态初始化
        this.tick = 0;
    }

    draw(ctx) {
        ctx.beginPath();
        ctx.shadowColor = "rgba(0,0,0,0.5)";
        ctx.shadowBlur = 5;

        if (this.type === 'mirror') {
            // === 金属折射板 ===
            ctx.lineWidth = 6;
            ctx.strokeStyle = '#a0a0a0'; // 银灰色
            ctx.shadowBlur = 15;
            ctx.shadowColor = "#00FFFF";
            ctx.beginPath();
            ctx.lineWidth = 8; 
            ctx.strokeStyle = "rgba(0,0,0,0.8)";
            ctx.moveTo(this.p1.x, this.p1.y);
            ctx.lineTo(this.p2.x, this.p2.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#FFFFFF"; // 纯白核心
            ctx.moveTo(this.p1.x, this.p1.y);
            ctx.lineTo(this.p2.x, this.p2.y);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // 铆钉装饰
            ctx.fillStyle = '#d0d0d0';
            ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 4, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y, 4, 0, Math.PI*2); ctx.fill();
        } 
        else if (this.type === 'target') {
            // === 怪物 (呼吸动画) ===
            const midX = (this.p1.x + this.p2.x) / 2;
            const midY = (this.p1.y + this.p2.y) / 2;
            
            this.tick++;
            // 计算缩放比例
            const scale = 1 + Math.sin(this.tick * 0.05) * 0.1;

            ctx.save();
            ctx.translate(midX, midY);
            ctx.scale(scale, scale); // 应用缩放

            // 尝试绘制图片，如果没有加载好则画红脸
            if(monsterImg.complete && monsterImg.naturalWidth !== 0){
                ctx.drawImage(monsterImg, -50, -50, 100, 100);
                ctx.drawImage(kunkunImage,-0,-0,50,50);
            } else {
                // 红色恶魔脸 (Fallback)
                ctx.fillStyle = '#cc0000';
                ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI*2); ctx.fill();

                // 眼睛
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.arc(-8, -5, 5, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(8, -5, 5, 0, Math.PI*2); ctx.fill();
                
                // 瞳孔
                ctx.fillStyle = '#000';
                ctx.beginPath(); ctx.arc(-8, -5, 2, 0, Math.PI*2); ctx.fill();
                ctx.beginPath(); ctx.arc(8, -5, 2, 0, Math.PI*2); ctx.fill();
            }
            ctx.restore();
        } 
        else {
            ctx.shadowBlur = 0; // 墙壁不发光

            // 底层黑边 (描边，防止在暗背景看不见)
            ctx.beginPath();
            ctx.lineWidth = 10;
            ctx.strokeStyle = "#000000";
            ctx.moveTo(this.p1.x, this.p1.y);
            ctx.lineTo(this.p2.x, this.p2.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.lineWidth = 6;
            ctx.strokeStyle = "#808080";
            ctx.moveTo(this.p1.x, this.p1.y);
            ctx.lineTo(this.p2.x, this.p2.y);
            ctx.stroke();
            
            // 节点
            ctx.fillStyle = '#222';
            ctx.beginPath(); ctx.arc(this.p1.x, this.p1.y, 4, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(this.p2.x, this.p2.y, 4, 0, Math.PI*2); ctx.fill();
        }
        ctx.shadowBlur = 0;
    }
}