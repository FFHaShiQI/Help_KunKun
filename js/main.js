function Init(){
    console.log("启动！");

    const canvas =document.getElementById('gameCanvas');

    const game = new Game(canvas);

    game.update();

    console.log("OK");
}

Init();