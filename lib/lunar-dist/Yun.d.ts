import { Lunar } from './Lunar';
import { Solar } from './Solar';
import { DaYun } from './DaYun';
export declare class Yun {
    private _gender;
    private _startYear;
    private _startMonth;
    private _startDay;
    private _forward;
    private _lunar;
    constructor(lunar: Lunar, gender: number);
    getGender(): number;
    getStartYear(): number;
    getStartMonth(): number;
    getStartDay(): number;
    isForward(): boolean;
    getLunar(): Lunar;
    getStartSolar(): Solar;
    getDaYun(): DaYun[];
}
