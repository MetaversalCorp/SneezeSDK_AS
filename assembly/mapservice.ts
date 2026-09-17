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

// MAP_SERVICE - the 592-byte map-service connection wire struct and its fluent
// builder. Fill one in guest memory (from the module's own knowledge, or from
// SERVICES::Get (name) which it parses), then hand it to
// FABRIC::Node_Map_Service, which passes its (offset, length) to the host.
// Layout mirrors sdk/include/sneeze_abi.h (SNEEZE_ABI_MAP_SERVICE) field for
// field.
//
// As with SNEEZE_ABI_MAPOBJECT, AssemblyScript has no packed struct, so the
// bytes are a flat block and every field is a store at its fixed offset. The
// offsets are the C struct's, in declaration order, and are the layout contract.

const OFFSET_NAMESPACE        : usize =   0;      // sNamespace            char[32]
const OFFSET_SERVICE          : usize =  32;      // sService              char[32]
const OFFSET_CONNECT          : usize =  64;      // sConnect              char[256]
const OFFSET_ROOT_URL         : usize = 320;      // sRootUrl              char[256]
const OFFSET_AUTH             : usize = 576;      // bAuth                 u8
const OFFSET_CLASS            : usize = 582;      // wClass                u16
const OFFSET_OBJECT_IX        : usize = 584;      // twObjectIx            u64

const NAMESPACE_BYTES         : i32   =  32;      // field widths, terminator included
const SERVICE_BYTES           : i32   =  32;
const CONNECT_BYTES           : i32   = 256;
const ROOT_URL_BYTES          : i32   = 256;

export class MAP_SERVICE
{
   static readonly SIZE : i32 = 592;

   private m_aByte : StaticArray<u8>;

   // A zeroed struct; fill it with the builder methods below.
   constructor ()
   {
      this.m_aByte = new StaticArray<u8> (MAP_SERVICE.SIZE);
   }

   static New () : MAP_SERVICE { return new MAP_SERVICE (); }

   Namespace (sNamespace: string) : MAP_SERVICE { this.Field_Set (OFFSET_NAMESPACE, NAMESPACE_BYTES, sNamespace); return this; }
   Service   (sService: string)   : MAP_SERVICE { this.Field_Set (OFFSET_SERVICE,   SERVICE_BYTES,   sService);   return this; }
   Connect   (sConnect: string)   : MAP_SERVICE { this.Field_Set (OFFSET_CONNECT,   CONNECT_BYTES,   sConnect);   return this; }
   RootUrl   (sRootUrl: string)   : MAP_SERVICE { this.Field_Set (OFFSET_ROOT_URL,  ROOT_URL_BYTES,  sRootUrl);   return this; }

   Auth     (bAuth: bool)     : MAP_SERVICE { store<u8>  (this.Pointer () + OFFSET_AUTH,      bAuth ? 1 : 0); return this; }
   Class    (wClass: u16)     : MAP_SERVICE { store<u16> (this.Pointer () + OFFSET_CLASS,     wClass);        return this; }
   ObjectIx (twObjectIx: u64) : MAP_SERVICE { store<u64> (this.Pointer () + OFFSET_OBJECT_IX, twObjectIx);    return this; }

   Pointer () : usize { return changetype<usize> (this.m_aByte); }

   // Copies a string into a fixed NUL-padded field, truncating so the last byte
   // always stays zero (the host reads these as C strings).
   private Field_Set (nField: usize, nWidth: i32, sValue: string) : void
   {
      let pBuffer = String.UTF8.encode (sValue);
      let nLength = pBuffer.byteLength < nWidth - 1 ? pBuffer.byteLength : nWidth - 1;

      memory.fill (this.Pointer () + nField, 0, <usize>nWidth);
      memory.copy (this.Pointer () + nField, changetype<usize> (pBuffer), <usize>nLength);
   }
}
