import { Lunar } from './Lunar';
import { Yun } from './Yun';
import { LiuNian } from './LiuNian';
import { XiaoYun } from './XiaoYun';
export declare class DaYun {
    private _startYear;
    private _endYear;
    private _startAge;
    private _endAge;
    private _index;
    private _yun;
    private _lunar;
    constructor(yun: Yun, index: number);
    getStartYear(): number;
    getEndYear(): number;
    getStartAge(): number;
    getEndAge(): number;
    getIndex(): number;
    getLunar(): Lunar;
    getGanZhi(): string;
    getXun(): string;
    getXunKong(): string;
    getLiuNian(): LiuNian[];
    getXiaoYun(): XiaoYun[];
}
