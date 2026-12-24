"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Yun = void 0;
var Solar_1 = require("./Solar");
var LunarUtil_1 = require("./LunarUtil");
var DaYun_1 = require("./DaYun");
var Yun = (function () {
    function Yun(lunar, gender) {
        this._gender = gender;
        this._lunar = lunar;
        var yang = 0 === lunar.getYearGanIndexExact() % 2;
        var man = 1 === gender;
        var forward = (yang && man) || (!yang && !man);
        this._forward = forward;
        var prev = lunar.getPrevJie();
        var next = lunar.getNextJie();
        var current = lunar.getSolar();
        var start = forward ? current : prev.getSolar();
        var end = forward ? next.getSolar() : current;
        var hourDiff = LunarUtil_1.LunarUtil.getTimeZhiIndex(end.toYmdHms().substr(11, 5)) - LunarUtil_1.LunarUtil.getTimeZhiIndex(start.toYmdHms().substr(11, 5));
        var endCalendar = new Date(end.getYear(), end.getMonth() - 1, end.getDay());
        var startCalendar = new Date(start.getYear(), start.getMonth() - 1, start.getDay());
        var dayDiff = Math.floor((endCalendar.getTime() - startCalendar.getTime()) / (1000 * 3600 * 24));
        if (hourDiff < 0) {
            hourDiff += 12;
            dayDiff--;
        }
        var monthDiff = Math.floor(hourDiff * 10 / 30);
        var month = dayDiff * 4 + monthDiff;
        var day = hourDiff * 10 - monthDiff * 30;
        var year = Math.floor(month / 12);
        month = month - year * 12;
        this._startYear = year;
        this._startMonth = month;
        this._startDay = day;
    }
    Yun.prototype.getGender = function () {
        return this._gender;
    };
    Yun.prototype.getStartYear = function () {
        return this._startYear;
    };
    Yun.prototype.getStartMonth = function () {
        return this._startMonth;
    };
    Yun.prototype.getStartDay = function () {
        return this._startDay;
    };
    Yun.prototype.isForward = function () {
        return this._forward;
    };
    Yun.prototype.getLunar = function () {
        return this._lunar;
    };
    Yun.prototype.getStartSolar = function () {
        var birth = this._lunar.getSolar();
        return Solar_1.Solar.fromDate(new Date(birth.getYear() + this._startYear, birth.getMonth() - 1 + this._startMonth, birth.getDay() + this._startDay));
    };
    Yun.prototype.getDaYun = function () {
        var l = [];
        for (var i = 0; i < 10; i++) {
            l.push(new DaYun_1.DaYun(this, i));
        }
        return l;
    };
    return Yun;
}());
exports.Yun = Yun;
//# sourceMappingURL=Yun.js.map