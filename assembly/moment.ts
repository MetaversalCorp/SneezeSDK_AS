// Copyright 2026 Metaversal Corporation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

// MOMENT - the 44-byte guest-resident wall-clock value produced by CHRONO.
//
// Like SNEEZE_ABI_MAPOBJECT this is a raw wire struct, but it flows host ->
// guest: the guest hands the host a zeroed MOMENT by (offset, length) and the
// host fills it in one call - both scalar forms (tm, dt) plus the full UTC and
// local calendar breakdowns - so every getter reads a cached field with no host
// crossing. Setters re-cross (the host owns all civil normalization) and rewrite
// the struct in place, matching JavaScript Date's mutable semantics.
//
// Sub-second is stored once, canonically, as dwFraction in 100 ns units; Tick
// (1/64 s) and Milli (ms) are derived views. A zeroed MOMENT (bMonth == 0) is
// the invalid sentinel.

import { kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_TYPE_PERFORMANCE } from "./abi";
import { kSNEEZE_ABI_METHOD_CHRONO_MOMENT, kSNEEZE_ABI_METHOD_CHRONO_SET, kSNEEZE_ABI_METHOD_CHRONO_NOW, kSNEEZE_ABI_METHOD_CHRONO_PARSE, kSNEEZE_ABI_METHOD_CHRONO_FORMAT, kSNEEZE_ABI_METHOD_PERFORMANCE_ORIGIN } from "./abi";
import { eSNEEZE_ABI_CHRONO_ZONE } from "./abi";
import { PACKET } from "./ffi";

// 100 ns units per derived sub-second grain. 1/64 s and 1 ms both divide
// 100 ns evenly (but not each other), so dwFraction round-trips both.
const HNS_PER_TICK  : u32 = 156250;    // 1/64 s
const HNS_PER_MS    : u32 = 10000;     // 1 ms

// CHRONO_MOMENT eSource discriminant.
const SOURCE_TIME   : i32 = 0;         // tm (1/64 s since 1601)
const SOURCE_DATE   : i32 = 1;         // dt (Unix ms)

const OFFSET_TIME   : usize =  0;      // tm                    i64
const OFFSET_DATE   : usize =  8;      // dt                    i64
const OFFSET_UTC    : usize = 16;      // Utc                   SNEEZE_ABI_CIVIL
const OFFSET_LOCAL  : usize = 28;      // Local                 SNEEZE_ABI_CIVIL
const OFFSET_ZONE   : usize = 40;      // nOffset               i32

// SNEEZE_ABI_CIVIL - one calendar breakdown, 12 bytes, embedded twice above.
const CIVIL_YEAR     : usize =  0;     // wYear                 i16
const CIVIL_MONTH    : usize =  2;     // bMonth                u8
const CIVIL_DAY      : usize =  3;     // bDay                  u8
const CIVIL_WEEKDAY  : usize =  4;     // bWeekday              u8
const CIVIL_HOUR     : usize =  5;     // bHour                 u8
const CIVIL_MINUTE   : usize =  6;     // bMinute               u8
const CIVIL_SECOND   : usize =  7;     // bSecond               u8
const CIVIL_FRACTION : usize =  8;     // dwFraction            u32

export class MOMENT
{
   static readonly SIZE : i32 = 44;

   private m_aByte : StaticArray<u8>;

   // --- Construction. A fresh MOMENT is the zeroed invalid sentinel until a
   //     host fill stamps it. The reserved twFabricIx in every CHRONO call is 0:
   //     clocks and civil logic are global, so a MOMENT needs no fabric. ---

   constructor ()
   {
      this.m_aByte = new StaticArray<u8> (MOMENT.SIZE);
   }

   static Null () : MOMENT { return new MOMENT (); }

   // Fills from a tm scalar (1/64 s since 1601, UTC).
   static From_Time (tm: i64) : MOMENT
   {
      let pMoment = MOMENT.Null ();

      pMoment.Scalar (SOURCE_TIME, tm);

      return pMoment;
   }

   // Fills from a dt scalar (Unix ms, UTC).
   static From_Date (dt: i64) : MOMENT
   {
      let pMoment = MOMENT.Null ();

      pMoment.Scalar (SOURCE_DATE, dt);

      return pMoment;
   }

   // Builds from civil components in the given zone (normalizes overflow, e.g.
   // month 13 -> next January). Sub-second is zero.
   static From_Parts (nYear: i32, nMonth: i32, nDay: i32, nHour: i32, nMinute: i32, nSecond: i32, eZone: eSNEEZE_ABI_CHRONO_ZONE) : MOMENT
   {
      let pMoment = MOMENT.Null ();

      pMoment.Set_Civil (eZone, nYear, nMonth, nDay, nHour, nMinute, nSecond, 0);

      return pMoment;
   }

   // Parses an ISO-8601 string. A trailing Z (or offset) is honored; a naive
   // string is read in eZone.
   static Parse (sText: string, eZone: eSNEEZE_ABI_CHRONO_ZONE) : MOMENT
   {
      let pMoment = MOMENT.Null ();
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_PARSE);

      pPacket.Write_Qword  (0);
      pPacket.Write_Number (eZone);
      pPacket.Write_Text   (sText);
      pPacket.Write_Bytes  (pMoment.Pointer (), MOMENT.SIZE);

      pPacket.Send ();

      return pMoment;
   }

   // Module-internal fills for the CHRONO / PERFORMANCE facades.

   static From_Now (twFabricIx: u64) : MOMENT
   {
      let pMoment = MOMENT.Null ();
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_NOW);

      pPacket.Write_Qword (twFabricIx);
      pPacket.Write_Bytes (pMoment.Pointer (), MOMENT.SIZE);

      pPacket.Send ();

      return pMoment;
   }

   static From_Origin (twFabricIx: u64) : MOMENT
   {
      let pMoment = MOMENT.Null ();
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_PERFORMANCE, kSNEEZE_ABI_METHOD_PERFORMANCE_ORIGIN);

      pPacket.Write_Qword (twFabricIx);
      pPacket.Write_Bytes (pMoment.Pointer (), MOMENT.SIZE);

      pPacket.Send ();

      return pMoment;
   }

   // --- Validity + raw scalars ---

   IsValid () : bool { return this.Civil_Month (this.Civil_Local ()) != 0; }

   Time        () : i64 { return load<i64> (this.Pointer () + OFFSET_TIME); }
   Date        () : i64 { return load<i64> (this.Pointer () + OFFSET_DATE); }
   Zone_Offset () : i32 { return load<i32> (this.Pointer () + OFFSET_ZONE); }

   // --- Local calendar accessors (JS Date's getFullYear/getMonth/... family) ---

   Year    () : i32 { return this.Civil_Year    (this.Civil_Local ()); }
   Month   () : i32 { return this.Civil_Month   (this.Civil_Local ()); }
   Day     () : i32 { return this.Civil_Day     (this.Civil_Local ()); }
   Weekday () : i32 { return this.Civil_Weekday (this.Civil_Local ()); }
   Hour    () : i32 { return this.Civil_Hour    (this.Civil_Local ()); }
   Minute  () : i32 { return this.Civil_Minute  (this.Civil_Local ()); }
   Second  () : i32 { return this.Civil_Second  (this.Civil_Local ()); }
   Milli   () : i32 { return <i32>(this.Civil_Fraction (this.Civil_Local ()) / HNS_PER_MS); }
   Tick    () : i32 { return <i32>(this.Civil_Fraction (this.Civil_Local ()) / HNS_PER_TICK); }

   // --- UTC calendar accessors (JS Date's getUTCFullYear/... family) ---

   Year_Utc    () : i32 { return this.Civil_Year    (this.Civil_Utc ()); }
   Month_Utc   () : i32 { return this.Civil_Month   (this.Civil_Utc ()); }
   Day_Utc     () : i32 { return this.Civil_Day     (this.Civil_Utc ()); }
   Weekday_Utc () : i32 { return this.Civil_Weekday (this.Civil_Utc ()); }
   Hour_Utc    () : i32 { return this.Civil_Hour    (this.Civil_Utc ()); }
   Minute_Utc  () : i32 { return this.Civil_Minute  (this.Civil_Utc ()); }
   Second_Utc  () : i32 { return this.Civil_Second  (this.Civil_Utc ()); }
   Milli_Utc   () : i32 { return <i32>(this.Civil_Fraction (this.Civil_Utc ()) / HNS_PER_MS); }
   Tick_Utc    () : i32 { return <i32>(this.Civil_Fraction (this.Civil_Utc ()) / HNS_PER_TICK); }

   // --- Local mutators. Each substitutes one component into the cached local
   //     breakdown and re-sends the whole set; the host renormalizes and
   //     rewrites both breakdowns + scalars in place (JS Date set* semantics). ---

   Year_Set   (nYear: i32)   : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL,   nYear,                 this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Month_Set  (nMonth: i32)  : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c),   nMonth,                 this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Day_Set    (nDay: i32)    : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c), this.Civil_Month (c),   nDay,               this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Hour_Set   (nHour: i32)   : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c),   nHour,              this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Minute_Set (nMinute: i32) : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c),   nMinute,             this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Second_Set (nSecond: i32) : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c),   nSecond,             <i32>this.Civil_Fraction (c)); }
   Milli_Set  (nMilli: i32)  : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), nMilli * <i32>HNS_PER_MS); }
   Tick_Set   (nTick: i32)   : void { let c = this.Civil_Local (); this.Set_Civil (kZONE_LOCAL, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), nTick  * <i32>HNS_PER_TICK); }

   // --- UTC mutators (JS Date setUTC* family) ---

   Year_Utc_Set   (nYear: i32)   : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC,   nYear,                 this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Month_Utc_Set  (nMonth: i32)  : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c),   nMonth,                 this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Day_Utc_Set    (nDay: i32)    : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c), this.Civil_Month (c),   nDay,               this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Hour_Utc_Set   (nHour: i32)   : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c),   nHour,              this.Civil_Minute (c), this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Minute_Utc_Set (nMinute: i32) : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c),   nMinute,             this.Civil_Second (c), <i32>this.Civil_Fraction (c)); }
   Second_Utc_Set (nSecond: i32) : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c),   nSecond,             <i32>this.Civil_Fraction (c)); }
   Milli_Utc_Set  (nMilli: i32)  : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), nMilli * <i32>HNS_PER_MS); }
   Tick_Utc_Set   (nTick: i32)   : void { let c = this.Civil_Utc (); this.Set_Civil (kZONE_UTC, this.Civil_Year (c), this.Civil_Month (c), this.Civil_Day (c), this.Civil_Hour (c), this.Civil_Minute (c), this.Civil_Second (c), nTick  * <i32>HNS_PER_TICK); }

   // Sets the whole instant from a dt scalar (Unix ms), JS Date's setTime.
   Date_Set (dt: i64) : void { this.Scalar (SOURCE_DATE, dt); }

   // --- Formatting ---

   // ISO-8601 UTC (YYYY-MM-DDTHH:MM:SS.mmmZ), built guest-side from the cached
   // UTC breakdown - no host crossing (JS toISOString).
   String_Iso () : string
   {
      let c    = this.Civil_Utc ();
      let nMs  = <i32>(this.Civil_Fraction (c) / HNS_PER_MS);

      return Text_Pad (this.Civil_Year (c), 4) + "-" + Text_Pad (this.Civil_Month (c), 2) + "-" + Text_Pad (this.Civil_Day (c), 2) + "T" + Text_Pad (this.Civil_Hour (c), 2) + ":" + Text_Pad (this.Civil_Minute (c), 2) + ":" + Text_Pad (this.Civil_Second (c), 2) + "." + Text_Pad (nMs, 3) + "Z";
   }

   // JSON serialization: the ISO-8601 UTC string (JS toJSON).
   Json () : string { return this.String_Iso (); }

   // Renders via the host's formatter. An empty sSpec yields the default ISO
   // rendering for the zone; a non-empty spec uses strftime-style fields.
   Format (eZone: eSNEEZE_ABI_CHRONO_ZONE, sSpec: string) : string
   {
      let sResult = "";
      let aByte   = new StaticArray<u8> (64);
      let nProbe  = this.Format_Into (eZone, sSpec, aByte);

      if (nProbe > 0)
      {
         let nNeeded = <i32>nProbe;
         let bValid  = true;

         if (nNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nNeeded);
            let nAgain = this.Format_Into (eZone, sSpec, aByte);

            if (nAgain > 0) { nNeeded = <i32>nAgain; }
            else            { bValid  = false; }
         }

         if (bValid)
         {
            let nCount = nNeeded < aByte.length ? nNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }

   // Local default rendering (JS toString).
   String () : string
   {
      return this.Format (eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_LOCAL, "");
   }

   // UTC default rendering (JS toUTCString).
   String_Utc () : string
   {
      return this.Format (eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC, "");
   }

   // --- Wire access ---

   Pointer () : usize { return changetype<usize> (this.m_aByte); }

   // -----------------------------------------------------------------------
   // Internals.
   // -----------------------------------------------------------------------

   // Both breakdowns are read in place through the block pointer, so a getter
   // costs one load and never copies the struct out.
   private Civil_Local () : usize { return this.Pointer () + OFFSET_LOCAL; }
   private Civil_Utc   () : usize { return this.Pointer () + OFFSET_UTC; }

   private Civil_Year     (nCivil: usize) : i32 { return <i32>load<i16> (nCivil + CIVIL_YEAR); }
   private Civil_Month    (nCivil: usize) : i32 { return <i32>load<u8>  (nCivil + CIVIL_MONTH); }
   private Civil_Day      (nCivil: usize) : i32 { return <i32>load<u8>  (nCivil + CIVIL_DAY); }
   private Civil_Weekday  (nCivil: usize) : i32 { return <i32>load<u8>  (nCivil + CIVIL_WEEKDAY); }
   private Civil_Hour     (nCivil: usize) : i32 { return <i32>load<u8>  (nCivil + CIVIL_HOUR); }
   private Civil_Minute   (nCivil: usize) : i32 { return <i32>load<u8>  (nCivil + CIVIL_MINUTE); }
   private Civil_Second   (nCivil: usize) : i32 { return <i32>load<u8>  (nCivil + CIVIL_SECOND); }
   private Civil_Fraction (nCivil: usize) : u32 { return      load<u32> (nCivil + CIVIL_FRACTION); }

   private Scalar (eSource: i32, qwValue: i64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_MOMENT);

      pPacket.Write_Qword  (0);
      pPacket.Write_Number (eSource);
      pPacket.Write_Qword  (<u64>qwValue);
      pPacket.Write_Bytes  (this.Pointer (), MOMENT.SIZE);

      pPacket.Send ();
   }

   private Set_Civil (eZone: i32, nYear: i32, nMonth: i32, nDay: i32, nHour: i32, nMinute: i32, nSecond: i32, nFraction: i32) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_SET);

      pPacket.Write_Qword  (0);
      pPacket.Write_Number (eZone);
      pPacket.Write_Number (nYear);
      pPacket.Write_Number (nMonth);
      pPacket.Write_Number (nDay);
      pPacket.Write_Number (nHour);
      pPacket.Write_Number (nMinute);
      pPacket.Write_Number (nSecond);
      pPacket.Write_Number (nFraction);
      pPacket.Write_Bytes  (this.Pointer (), MOMENT.SIZE);

      pPacket.Send ();
   }

   private Format_Into (eZone: eSNEEZE_ABI_CHRONO_ZONE, sSpec: string, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_FORMAT);

      pPacket.Write_Qword  (0);
      pPacket.Write_Number (eZone);
      pPacket.Write_Text   (sSpec);
      pPacket.Write_Bytes  (this.Pointer (), MOMENT.SIZE);
      pPacket.Write_Bytes  (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }
}

const kZONE_UTC   : i32 = <i32>eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC;
const kZONE_LOCAL : i32 = <i32>eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_LOCAL;

function Text_Pad (nValue: i32, nWidth: i32) : string
{
   return nValue.toString ().padStart (nWidth, "0");
}
