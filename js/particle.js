class Particle{
    constructor(x,y,color){
        this.x=x;
        this.y=y;
        //随即方向飞剑
        const angle =Math.random() * Math.PI* 2;
        //随机速度
        const speed = Math.random()*3+1;

        this.vx = Math.cos(angle)*speed;
        this.vy = Math.sin(angle)*speed;

        this.life = 1.0;
        this.color = color;
    }

    update(){
        this.x += this.vx;
        this.y += this.vy;
        this.life -= 0.05;
    }

    draw(ctx){
        if(this.life<=0) return;

        ctx.save();
        ctx.globalAlpha=this.life;
        ctx.fillStyle=this.color;

        ctx.beginPath();
        ctx.arc(this.x,this.y,2,0,Math.PI*2);
        ctx.fill();

        ctx.restore();
    }
}