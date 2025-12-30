
//让向量长度变成 1
function normalize(v) {
    const len = Math.sqrt(v.x * v.x + v.y * v.y);
    if (len === 0) return { x: 0, y: 0 };
    return { x: v.x / len, y: v.y / len };
}

//点积 (计算两个向量的投影，用于反射公式) - ✨新增
function dotProduct(v1, v2) {
    return v1.x * v2.x + v1.y * v2.y;
}

//计算反射向量
// incident: 入射光方向
// normal: 墙壁的法线(垂直于墙面的方向)
function getReflection(incident, normal) {
    // 公式: R = I - 2 * (I · N) * N
    const dot = dotProduct(incident, normal);
    return {
        x: incident.x - 2 * dot * normal.x,
        y: incident.y - 2 * dot * normal.y
    };
}

function getIntersection(rayStart, rayDir, wallStart, wallEnd) {
    const r_px = rayStart.x; const r_py = rayStart.y;
    const r_dx = rayDir.x;   const r_dy = rayDir.y;
    const s_px = wallStart.x; const s_py = wallStart.y;
    const s_dx = wallEnd.x - wallStart.x;
    const s_dy = wallEnd.y - wallStart.y;

    const r_mag = Math.sqrt(r_dx * r_dx + r_dy * r_dy);
    const s_mag = Math.sqrt(s_dx * s_dx + s_dy * s_dy);

    if (r_dx / r_mag == s_dx / s_mag && r_dy / r_mag == s_dy / s_mag) return null;

    const T2 = (r_dx * (s_py - r_py) + r_dy * (r_px - s_px)) / (s_dx * r_dy - s_dy * r_dx);
    const T1 = (s_px + s_dx * T2 - r_px) / r_dx;

    //防止光线卡出墙，稍后解释
    if (T1 > 0.001 && T2 >= 0 && T2 <= 1) {
        return {
            x: r_px + r_dx * T1,
            y: r_py + r_dy * T1,
            param: T1
        };
    }
    return null;
}

/**
 * 计算点 point {x,y} 到线段 (p1-p2) 的最短距离
 * 用来判断鼠标有没有点中jingz
 */
function getDistToSegment(point, p1, p2) {
    const x = point.x; const y = point.y;
    const x1 = p1.x; const y1 = p1.y;
    const x2 = p2.x; const y2 = p2.y;

    const A = x - x1;
    const B = y - y1;
    const C = x2 - x1;
    const D = y2 - y1;

    const dot = A * C + B * D;
    const len_sq = C * C + D * D;
    let param = -1;

    if (len_sq !== 0) param = dot / len_sq;

    let xx, yy;

    if (param < 0) {
        xx = x1; yy = y1;
    } else if (param > 1) {
        xx = x2; yy = y2;
    } else {
        xx = x1 + param * C;
        yy = y1 + param * D;
    }

    const dx = x - xx;
    const dy = y - yy;
    return Math.sqrt(dx * dx + dy * dy);
}