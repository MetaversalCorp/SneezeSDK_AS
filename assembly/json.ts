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

// A minimal JSON reader, private to the SDK. It exists only to parse the Open
// snapshot, so it stays deliberately small: no writer, no schema, no error
// reporting. Malformed input yields empty values rather than a failure, matching
// the Rust SDK's every-field-defaulted contract (there nanoserde plus
// unwrap_or_default; here the same outcome with no guest-visible dependency).
// A missing member reads back as the shared null value, so callers chain without
// a nullability check at every step.

export enum eJSON_TYPE
{
   kJSON_TYPE_NULL                                                = 0,
   kJSON_TYPE_BOOLEAN                                             = 1,
   kJSON_TYPE_NUMBER                                              = 2,
   kJSON_TYPE_STRING                                              = 3,
   kJSON_TYPE_ARRAY                                               = 4,
   kJSON_TYPE_OBJECT                                              = 5,
}

const CODE_TAB             : i32 = 0x09;
const CODE_LINEFEED        : i32 = 0x0A;
const CODE_RETURN          : i32 = 0x0D;
const CODE_SPACE           : i32 = 0x20;
const CODE_QUOTE           : i32 = 0x22;
const CODE_PLUS            : i32 = 0x2B;
const CODE_COMMA           : i32 = 0x2C;
const CODE_MINUS           : i32 = 0x2D;
const CODE_PERIOD          : i32 = 0x2E;
const CODE_ZERO            : i32 = 0x30;
const CODE_NINE            : i32 = 0x39;
const CODE_COLON           : i32 = 0x3A;
const CODE_A_UPPER         : i32 = 0x41;
const CODE_E_UPPER         : i32 = 0x45;
const CODE_F_UPPER         : i32 = 0x46;
const CODE_BRACKET_OPEN    : i32 = 0x5B;
const CODE_BACKSLASH       : i32 = 0x5C;
const CODE_BRACKET_CLOSE   : i32 = 0x5D;
const CODE_A_LOWER         : i32 = 0x61;
const CODE_B_LOWER         : i32 = 0x62;
const CODE_E_LOWER         : i32 = 0x65;
const CODE_F_LOWER         : i32 = 0x66;
const CODE_N_LOWER         : i32 = 0x6E;
const CODE_R_LOWER         : i32 = 0x72;
const CODE_T_LOWER         : i32 = 0x74;
const CODE_U_LOWER         : i32 = 0x75;
const CODE_BRACE_OPEN      : i32 = 0x7B;
const CODE_BRACE_CLOSE     : i32 = 0x7D;

// ---------------------------------------------------------------------------
// JSON_VALUE - one parsed node. Objects keep parallel key/value arrays (a
// snapshot section has a handful of members, so a linear probe beats a map).
// ---------------------------------------------------------------------------

export class JSON_VALUE
{
   private m_eType   : eJSON_TYPE;
   private m_sText   : string;
   private m_dNumber : f64;
   private m_bTrue   : bool;
   private m_aKey    : Array<string>;
   private m_aValue  : Array<JSON_VALUE>;

   constructor (eType: eJSON_TYPE)
   {
      this.m_eType   = eType;
      this.m_sText   = "";
      this.m_dNumber = 0.0;
      this.m_bTrue   = false;
      this.m_aKey    = new Array<string> ();
      this.m_aValue  = new Array<JSON_VALUE> ();
   }

   static Null        ()              : JSON_VALUE { return new JSON_VALUE (eJSON_TYPE.kJSON_TYPE_NULL); }
   static New_Object  ()              : JSON_VALUE { return new JSON_VALUE (eJSON_TYPE.kJSON_TYPE_OBJECT); }
   static New_Array   ()              : JSON_VALUE { return new JSON_VALUE (eJSON_TYPE.kJSON_TYPE_ARRAY); }

   static From_Text    (sText: string) : JSON_VALUE
   {
      let pValue = new JSON_VALUE (eJSON_TYPE.kJSON_TYPE_STRING);

      pValue.m_sText = sText;

      return pValue;
   }

   static From_Number  (dNumber: f64) : JSON_VALUE
   {
      let pValue = new JSON_VALUE (eJSON_TYPE.kJSON_TYPE_NUMBER);

      pValue.m_dNumber = dNumber;

      return pValue;
   }

   static From_Boolean (bTrue: bool) : JSON_VALUE
   {
      let pValue = new JSON_VALUE (eJSON_TYPE.kJSON_TYPE_BOOLEAN);

      pValue.m_bTrue = bTrue;

      return pValue;
   }

   Type    () : eJSON_TYPE { return this.m_eType; }
   Count   () : i32        { return this.m_aValue.length; }
   IsValid () : bool       { return this.m_eType != eJSON_TYPE.kJSON_TYPE_NULL; }

   Member_Add (sKey: string, pValue: JSON_VALUE) : void
   {
      this.m_aKey.push (sKey);
      this.m_aValue.push (pValue);
   }

   Item_Add (pValue: JSON_VALUE) : void
   {
      this.m_aValue.push (pValue);
   }

   At (nIz: i32) : JSON_VALUE
   {
      let pValue = VALUE_NULL;

      if (nIz >= 0  &&  nIz < this.m_aValue.length)
      {
         pValue = this.m_aValue[nIz];
      }

      return pValue;
   }

   Member (sKey: string) : JSON_VALUE
   {
      let pValue = VALUE_NULL;

      for (let nIz = 0; nIz < this.m_aKey.length; nIz++)
      {
         if (this.m_aKey[nIz] == sKey)
         {
            pValue = this.m_aValue[nIz];
         }
      }

      return pValue;
   }

   Self_Text    () : string { return this.m_sText; }
   Self_Number  () : f64    { return this.m_dNumber; }
   Self_Boolean () : bool   { return this.m_bTrue; }

   Text    (sKey: string) : string { return this.Member (sKey).Self_Text (); }
   Number  (sKey: string) : f64    { return this.Member (sKey).Self_Number (); }
   Integer (sKey: string) : i32    { return <i32>this.Member (sKey).Self_Number (); }
   Boolean (sKey: string) : bool   { return this.Member (sKey).Self_Boolean (); }
}

const VALUE_NULL : JSON_VALUE = JSON_VALUE.Null ();

// ---------------------------------------------------------------------------
// JSON_READER - a recursive-descent scan over one document. Every step is
// guaranteed to consume at least one character, so malformed input terminates.
// ---------------------------------------------------------------------------

export class JSON_READER
{
   private m_sText : string;
   private m_nIz   : i32;

   constructor (sText: string)
   {
      this.m_sText = sText;
      this.m_nIz   = 0;
   }

   static Parse (sText: string) : JSON_VALUE
   {
      let pReader = new JSON_READER (sText);

      return pReader.Value ();
   }

   Value () : JSON_VALUE
   {
      let pValue = VALUE_NULL;

      this.Space ();

      let nCode = this.Peek ();

      if (nCode == CODE_BRACE_OPEN)
      {
         pValue = this.Object_Value ();
      }
      else if (nCode == CODE_BRACKET_OPEN)
      {
         pValue = this.Array_Value ();
      }
      else if (nCode == CODE_QUOTE)
      {
         pValue = JSON_VALUE.From_Text (this.Text_Value ());
      }
      else if (nCode == CODE_T_LOWER)
      {
         this.Literal (4);
         pValue = JSON_VALUE.From_Boolean (true);
      }
      else if (nCode == CODE_F_LOWER)
      {
         this.Literal (5);
         pValue = JSON_VALUE.From_Boolean (false);
      }
      else if (nCode == CODE_N_LOWER)
      {
         this.Literal (4);
      }
      else if (nCode == CODE_MINUS  ||  (nCode >= CODE_ZERO  &&  nCode <= CODE_NINE))
      {
         pValue = JSON_VALUE.From_Number (this.Number_Value ());
      }
      else if (nCode != -1)
      {
         this.m_nIz++;
      }

      return pValue;
   }

   private Object_Value () : JSON_VALUE
   {
      let pValue = JSON_VALUE.New_Object ();

      this.m_nIz++;
      this.Space ();

      while (this.Peek () == CODE_QUOTE)
      {
         let sKey = this.Text_Value ();

         this.Space ();

         if (this.Peek () == CODE_COLON)
         {
            this.m_nIz++;
         }

         pValue.Member_Add (sKey, this.Value ());

         this.Space ();

         if (this.Peek () == CODE_COMMA)
         {
            this.m_nIz++;
            this.Space ();
         }
      }

      if (this.Peek () == CODE_BRACE_CLOSE)
      {
         this.m_nIz++;
      }

      return pValue;
   }

   private Array_Value () : JSON_VALUE
   {
      let pValue = JSON_VALUE.New_Array ();

      this.m_nIz++;
      this.Space ();

      while (this.Peek () != CODE_BRACKET_CLOSE  &&  this.Peek () != -1)
      {
         pValue.Item_Add (this.Value ());

         this.Space ();

         if (this.Peek () == CODE_COMMA)
         {
            this.m_nIz++;
            this.Space ();
         }
      }

      if (this.Peek () == CODE_BRACKET_CLOSE)
      {
         this.m_nIz++;
      }

      return pValue;
   }

   private Text_Value () : string
   {
      let sText = "";

      if (this.Peek () == CODE_QUOTE)
      {
         this.m_nIz++;

         while (this.Peek () != CODE_QUOTE  &&  this.Peek () != -1)
         {
            if (this.Peek () == CODE_BACKSLASH)
            {
               this.m_nIz++;
               sText += this.Escape ();
            }
            else
            {
               sText += String.fromCharCode (this.Peek ());
               this.m_nIz++;
            }
         }

         if (this.Peek () == CODE_QUOTE)
         {
            this.m_nIz++;
         }
      }

      return sText;
   }

   private Escape () : string
   {
      let sText = "";
      let nCode = this.Peek ();

      this.m_nIz++;

      if (nCode == CODE_N_LOWER)
      {
         sText = "\n";
      }
      else if (nCode == CODE_R_LOWER)
      {
         sText = "\r";
      }
      else if (nCode == CODE_T_LOWER)
      {
         sText = "\t";
      }
      else if (nCode == CODE_B_LOWER)
      {
         sText = String.fromCharCode (0x08);
      }
      else if (nCode == CODE_F_LOWER)
      {
         sText = String.fromCharCode (0x0C);
      }
      else if (nCode == CODE_U_LOWER)
      {
         let nUnit = 0;

         for (let nIz = 0; nIz < 4; nIz++)
         {
            nUnit = (nUnit << 4)  |  this.Nibble ();
         }

         sText = String.fromCharCode (nUnit);
      }
      else if (nCode != -1)
      {
         sText = String.fromCharCode (nCode);         // \" \\ \/ and anything unrecognized
      }

      return sText;
   }

   private Nibble () : i32
   {
      let nValue = 0;
      let nCode  = this.Peek ();

      if (nCode >= CODE_ZERO  &&  nCode <= CODE_NINE)
      {
         nValue = nCode - CODE_ZERO;
      }
      else if (nCode >= CODE_A_LOWER  &&  nCode <= CODE_F_LOWER)
      {
         nValue = nCode - CODE_A_LOWER + 10;
      }
      else if (nCode >= CODE_A_UPPER  &&  nCode <= CODE_F_UPPER)
      {
         nValue = nCode - CODE_A_UPPER + 10;
      }

      if (nCode != -1)
      {
         this.m_nIz++;
      }

      return nValue;
   }

   private Number_Value () : f64
   {
      let nStart = this.m_nIz;
      let bScan  = true;

      while (bScan)
      {
         let nCode = this.Peek ();

         bScan = (nCode == CODE_MINUS  ||  nCode == CODE_PLUS  ||  nCode == CODE_PERIOD  ||  nCode == CODE_E_LOWER  ||  nCode == CODE_E_UPPER  ||  (nCode >= CODE_ZERO  &&  nCode <= CODE_NINE));

         if (bScan)
         {
            this.m_nIz++;
         }
      }

      return parseFloat (this.m_sText.substring (nStart, this.m_nIz));
   }

   private Literal (nLength: i32) : void
   {
      this.m_nIz += nLength;
   }

   private Space () : void
   {
      let bScan = true;

      while (bScan)
      {
         let nCode = this.Peek ();

         bScan = (nCode == CODE_SPACE  ||  nCode == CODE_TAB  ||  nCode == CODE_LINEFEED  ||  nCode == CODE_RETURN);

         if (bScan)
         {
            this.m_nIz++;
         }
      }
   }

   private Peek () : i32
   {
      let nCode = -1;

      if (this.m_nIz < this.m_sText.length)
      {
         nCode = this.m_sText.charCodeAt (this.m_nIz);
      }

      return nCode;
   }
}

// A u64 arrives as a decimal string (it is beyond JSON's safe integer range), so
// it is accumulated digit by digit rather than routed through f64. Any non-digit
// makes the whole string invalid and yields 0, matching Rust's parse().unwrap_or (0).
export function Text_To_Qword (sText: string) : u64
{
   let qwValue : u64  = 0;
   let bValid  : bool = sText.length > 0;

   for (let nIz = 0; nIz < sText.length; nIz++)
   {
      let nCode = sText.charCodeAt (nIz);

      if (nCode >= CODE_ZERO  &&  nCode <= CODE_NINE)
      {
         qwValue = qwValue * 10 + <u64>(nCode - CODE_ZERO);
      }
      else
      {
         bValid = false;
      }
   }

   return bValid ? qwValue : 0;
}
