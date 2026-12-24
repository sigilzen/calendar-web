import { Dictionary } from './Dictionary';
export declare class SolarUtil {
    static BASE_YEAR: number;
    static BASE_MONTH: number;
    static BASE_DAY: number;
    static WEEK: string[];
    static DAYS_OF_MONTH: number[];
    static XINGZUO: string[];
    static FESTIVAL: Dictionary<string>;
    static OTHER_FESTIVAL: Dictionary<string[]>;
    static WEEK_FESTIVAL: Dictionary<string>;
    static isLeapYear(year: number): boolean;
    static getDaysOfMonth(year: number, month: number): number;
    static getWeeksOfMonth(year: number, month: number, start: number): number;
}
