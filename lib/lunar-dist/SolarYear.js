"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SolarYear = void 0;
var SolarMonth_1 = require("./SolarMonth");
var SolarYear = (function () {
    function SolarYear(year) {
        this._year = year;
        this._calendar = new Date("".concat(year, "/1/1"));
    }
    SolarYear.fromYear = function (year) {
        return new SolarYear(year);
    };
    SolarYear.fromDate = function (date) {
        return SolarYear.fromYear(date.getFullYear());
    };
    SolarYear.prototype.getYear = function () {
        return this._year;
    };
    SolarYear.prototype.next = function (years) {
        if (0 === years) {
            return SolarYear.fromYear(this._year);
        }
        var date = new Date("".concat(this._year, "/1/1"));
        date.setFullYear(date.getFullYear() + years);
        return SolarYear.fromDate(date);
    };
    SolarYear.prototype.getMonths = function () {
        var l = [];
        var m = SolarMonth_1.SolarMonth.fromYm(this._year, 1);
        l.push(m);
        for (var i = 1; i < 12; i++) {
            l.push(m.next(i));
        }
        return l;
    };
    SolarYear.prototype.toString = function () {
        return "".concat(this.getYear());
    };
    SolarYear.prototype.toFullString = function () {
        return "".concat(this.getYear(), "\u5E74");
    };
    return SolarYear;
}());
exports.SolarYear = SolarYear;
//# sourceMappingURL=SolarYear.js.map