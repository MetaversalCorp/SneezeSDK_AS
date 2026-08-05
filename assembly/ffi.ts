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

// The single host import (Sneeze.Call) and the packet writer that feeds it.

// The one guest -> host crossover. The guest packs a request into its own linear
// memory and passes (offset, size); the host reads the header, routes on
// (wType, wMethod), and returns an i64.
@external ("Sneeze", "Call")
declare function Call (nOffset: i32, nSize: i32) : i64;

export function CallHost (nOffset: i32, nSize: i32) : i64
{
   return Call (nOffset, nSize);
}

// Builds one request packet: an 8-byte header (wType, wMethod, dwSize) followed
// by little-endian scalar fields. Send patches the size and calls the host.
// Little-endian needs no conversion - wasm stores are little-endian already.
//
// String and byte arguments are passed by (offset, length) into the guest's own
// memory, so the referenced buffer must outlive Send. Encoded strings are held
// in m_aBuffer for exactly that reason: the packet owns them until Send returns,
// so the collector cannot reclaim a buffer the host is about to read.
export class PACKET
{
   static readonly CAPACITY : i32 = 96;

   private m_aByte     : StaticArray<u8>;
   private m_nCapacity : i32;
   private m_nSize     : i32;
   private m_aBuffer   : Array<ArrayBuffer>;

   constructor (wType: u16, wMethod: u16)
   {
      this.m_aByte     = new StaticArray<u8> (PACKET.CAPACITY);
      this.m_nCapacity = PACKET.CAPACITY;
      this.m_nSize     = 8;
      this.m_aBuffer   = new Array<ArrayBuffer> ();

      store<u16> (this.Pointer (),     wType);
      store<u16> (this.Pointer () + 2, wMethod);
      store<u32> (this.Pointer () + 4, 0);            // dwSize placeholder, patched in Send
   }

   Write_Qword (qwValue: u64) : PACKET
   {
      this.Reserve (8);
      store<u64> (this.Pointer () + <usize>this.m_nSize, qwValue);
      this.m_nSize += 8;

      return this;
   }

   Write_Number (nValue: i32) : PACKET
   {
      this.Reserve (4);
      store<i32> (this.Pointer () + <usize>this.m_nSize, nValue);
      this.m_nSize += 4;

      return this;
   }

   Write_Double (dValue: f64) : PACKET
   {
      this.Reserve (8);
      store<f64> (this.Pointer () + <usize>this.m_nSize, dValue);
      this.m_nSize += 8;

      return this;
   }

   Write_Bytes (nOffset: usize, nLength: i32) : PACKET
   {
      this.Write_Number (<i32>nOffset);
      this.Write_Number (nLength);

      return this;
   }

   Write_Text (sText: string) : PACKET
   {
      let pBuffer = String.UTF8.encode (sText);

      this.m_aBuffer.push (pBuffer);

      return this.Write_Bytes (changetype<usize> (pBuffer), pBuffer.byteLength);
   }

   Send () : i64
   {
      store<u32> (this.Pointer () + 4, <u32>(this.m_nSize - 8));

      return CallHost (<i32>this.Pointer (), this.m_nSize);
   }

   private Pointer () : usize
   {
      return changetype<usize> (this.m_aByte);
   }

   private Reserve (nBytes: i32) : void
   {
      if (this.m_nSize + nBytes > this.m_nCapacity)
      {
         let nCapacity = this.m_nCapacity * 2;

         while (this.m_nSize + nBytes > nCapacity)
         {
            nCapacity *= 2;
         }

         let aByte = new StaticArray<u8> (nCapacity);

         memory.copy (changetype<usize> (aByte), this.Pointer (), <usize>this.m_nSize);

         this.m_aByte     = aByte;
         this.m_nCapacity = nCapacity;
      }
   }
}
