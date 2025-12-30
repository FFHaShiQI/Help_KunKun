class Bullet{
    constructor(x,y,dir){
        this.x=x;
        this.y=y;
        this.speed =5 ;
        const nd=normalize(dir);
        this.vx = nd.x * this.speed;
        this.vy = nd.y * this.speed;
        this.dead = false;
        // 拖尾
        this.trail = [];
    }

    update() {
        if(this.dead) return;
        this.trail.push({x: this.x, y: this.y});
        if(this.trail.length > 8) this.trail.shift(); // 拖尾长度
        this.x += this.vx;
        this.y += this.vy;
    }

    draw(ctx){
        if(this.dead) return;

        ctx.beginPath();
        ctx.strokeStyle = 'rgba(255, 200, 50, 0.6)';
        ctx.lineWidth = 3;
        this.trail.forEach((p,i)=>{
            if(i==0) ctx.moveTo(p.x,p.y);
            else ctx.lineTo(p.x,p.y);
        });
        ctx.stroke();

        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.arc(this.x,this.y,5,50,Math.PI*2);
        ctx.fill();
    }
}
