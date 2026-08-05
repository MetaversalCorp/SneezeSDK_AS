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

// SNEEZE_ABI_MAPOBJECT - the 528-byte map-object wire struct and its fluent
// builder. Fill one in guest memory, then hand it to SCENE::Node_Root /
// SCENE::Node_Open, which pass its (offset, length) to the host. Layout mirrors
// include/Map_Object.h / sdk/include/sneeze_abi.h field for field.
//
// AssemblyScript has no packed struct, so the bytes are held as a flat block and
// every field is a store at its fixed offset. The offsets below are the C
// struct's, in declaration order, and are the layout contract - they must move
// only when the header does.

import { kSNEEZE_ABI_MAP_OBJECT_CLASS_ROOT, kSNEEZE_ABI_MAP_OBJECT_CLASS_CELESTIAL, kSNEEZE_ABI_MAP_OBJECT_CLASS_TERRESTRIAL, kSNEEZE_ABI_MAP_OBJECT_CLASS_PHYSICAL, kSNEEZE_ABI_MAP_OBJECT_CLASS_PANEL, kSNEEZE_ABI_MAP_OBJECT_CLASS_LIGHT } from "./abi";
import { SNEEZE_OBJECTIX_CLASS, SNEEZE_OBJECTIX_COMPOSE, SNEEZE_OBJECTIX_IDENTITY } from "./abi";

const OFFSET_COMPOSED_PARENT  : usize =   0;      // qwComposed_Parent     u64
const OFFSET_COMPOSED_SELF    : usize =   8;      // qwComposed_Self       u64
const OFFSET_EVENT            : usize =  16;      // qwEvent               u64
const OFFSET_NAME             : usize =  24;      // wsName                u16[48]
const OFFSET_TYPE             : usize = 120;      // bType                 u8
const OFFSET_SUBTYPE          : usize = 121;      // bSubtype              u8
const OFFSET_FICTION          : usize = 122;      // bFiction              u8
const OFFSET_OWNER            : usize = 128;      // twOwner               u64
const OFFSET_RESOURCE         : usize = 136;      // qwResource            u64
const OFFSET_NAME_RESOURCE    : usize = 144;      // sName_Resource        char[64]
const OFFSET_REFERENCE        : usize = 208;      // sReference            char[128]
const OFFSET_POSITION         : usize = 336;      // d3Position            f64[3]
const OFFSET_ROTATION         : usize = 360;      // d4Rotation            f64[4]
const OFFSET_SCALE            : usize = 392;      // d3Scale               f64[3]
const OFFSET_PERIOD           : usize = 416;      // tmPeriod              i64
const OFFSET_ORIGIN           : usize = 424;      // tmOrigin              i64
const OFFSET_A                : usize = 432;      // dA                    f64
const OFFSET_B                : usize = 440;      // dB                    f64
const OFFSET_MAX              : usize = 472;      // d3Max                 f64[3]
const OFFSET_MASS             : usize = 496;      // fMass                 f32
const OFFSET_GRAVITY          : usize = 500;      // fGravity              f32
const OFFSET_COLOR            : usize = 504;      // fColor                f32
const OFFSET_BRIGHTNESS       : usize = 508;      // fBrightness           f32
const OFFSET_REFLECTIVITY     : usize = 512;      // fReflectivity         f32

const NAME_UNITS              : i32   =  48;      // wsName code unit count
const REFERENCE_BYTES         : i32   = 127;      // sReference, less the terminator

export class SNEEZE_ABI_MAPOBJECT
{
   static readonly SIZE : i32 = 528;

   private m_aByte : StaticArray<u8>;

   // --- Construction: one factory per class. Self starts as SNEEZE_OBJECTIX_IDENTITY
   //     ("assign me the next free index"); override with ObjectIx. ---

   constructor ()
   {
      this.m_aByte = new StaticArray<u8> (SNEEZE_ABI_MAPOBJECT.SIZE);
   }

   static New (wClass: u16) : SNEEZE_ABI_MAPOBJECT
   {
      let pObject = new SNEEZE_ABI_MAPOBJECT ();

      store<u64> (pObject.Pointer () + OFFSET_COMPOSED_SELF, SNEEZE_OBJECTIX_COMPOSE (wClass, SNEEZE_OBJECTIX_IDENTITY));

      pObject.Scale    (1.0);
      pObject.Rotation (0.0, 0.0, 0.0, 1.0);

      return pObject;
   }

   static Root        () : SNEEZE_ABI_MAPOBJECT { return SNEEZE_ABI_MAPOBJECT.New (kSNEEZE_ABI_MAP_OBJECT_CLASS_ROOT); }
   static Celestial   () : SNEEZE_ABI_MAPOBJECT { return SNEEZE_ABI_MAPOBJECT.New (kSNEEZE_ABI_MAP_OBJECT_CLASS_CELESTIAL); }
   static Terrestrial () : SNEEZE_ABI_MAPOBJECT { return SNEEZE_ABI_MAPOBJECT.New (kSNEEZE_ABI_MAP_OBJECT_CLASS_TERRESTRIAL); }
   static Physical    () : SNEEZE_ABI_MAPOBJECT { return SNEEZE_ABI_MAPOBJECT.New (kSNEEZE_ABI_MAP_OBJECT_CLASS_PHYSICAL); }
   static Panel       () : SNEEZE_ABI_MAPOBJECT { return SNEEZE_ABI_MAPOBJECT.New (kSNEEZE_ABI_MAP_OBJECT_CLASS_PANEL); }
   static Light       () : SNEEZE_ABI_MAPOBJECT { return SNEEZE_ABI_MAPOBJECT.New (kSNEEZE_ABI_MAP_OBJECT_CLASS_LIGHT); }

   // --- Identity ---

   Parent (wClass: u16, twObjectIx: u64) : SNEEZE_ABI_MAPOBJECT
   {
      store<u64> (this.Pointer () + OFFSET_COMPOSED_PARENT, SNEEZE_OBJECTIX_COMPOSE (wClass, twObjectIx));

      return this;
   }

   ObjectIx (twObjectIx: u64) : SNEEZE_ABI_MAPOBJECT
   {
      let wClass = SNEEZE_OBJECTIX_CLASS (load<u64> (this.Pointer () + OFFSET_COMPOSED_SELF));

      store<u64> (this.Pointer () + OFFSET_COMPOSED_SELF, SNEEZE_OBJECTIX_COMPOSE (wClass, twObjectIx));

      return this;
   }

   // --- Name / resource (UTF-16 name; UTF-8 reference URL) ---

   Name (sName: string) : SNEEZE_ABI_MAPOBJECT
   {
      let nCount = sName.length < NAME_UNITS ? sName.length : NAME_UNITS;

      memory.fill (this.Pointer () + OFFSET_NAME, 0, <usize>(NAME_UNITS * 2));

      for (let nIz = 0; nIz < nCount; nIz++)
      {
         store<u16> (this.Pointer () + OFFSET_NAME + <usize>(nIz * 2), <u16>sName.charCodeAt (nIz));
      }

      return this;
   }

   Reference (sReference: string) : SNEEZE_ABI_MAPOBJECT
   {
      let pBuffer = String.UTF8.encode (sReference);
      let nLength = pBuffer.byteLength < REFERENCE_BYTES ? pBuffer.byteLength : REFERENCE_BYTES;

      memory.fill (this.Pointer () + OFFSET_REFERENCE, 0, <usize>(REFERENCE_BYTES + 1));
      memory.copy (this.Pointer () + OFFSET_REFERENCE, changetype<usize> (pBuffer), <usize>nLength);

      return this;
   }

   // --- Type ---

   Type    (bType: u8)    : SNEEZE_ABI_MAPOBJECT { store<u8> (this.Pointer () + OFFSET_TYPE,    bType);    return this; }
   Subtype (bSubtype: u8) : SNEEZE_ABI_MAPOBJECT { store<u8> (this.Pointer () + OFFSET_SUBTYPE, bSubtype); return this; }

   // --- Transform ---

   Position (dX: f64, dY: f64, dZ: f64) : SNEEZE_ABI_MAPOBJECT
   {
      this.Vector (OFFSET_POSITION, dX, dY, dZ);

      return this;
   }

   Rotation (dX: f64, dY: f64, dZ: f64, dW: f64) : SNEEZE_ABI_MAPOBJECT
   {
      this.Vector (OFFSET_ROTATION, dX, dY, dZ);
      store<f64> (this.Pointer () + OFFSET_ROTATION + 24, dW);

      return this;
   }

   Scale (dScale: f64) : SNEEZE_ABI_MAPOBJECT
   {
      this.Vector (OFFSET_SCALE, dScale, dScale, dScale);

      return this;
   }

   Scale_Axes (dX: f64, dY: f64, dZ: f64) : SNEEZE_ABI_MAPOBJECT
   {
      this.Vector (OFFSET_SCALE, dX, dY, dZ);

      return this;
   }

   Bound (dX: f64, dY: f64, dZ: f64) : SNEEZE_ABI_MAPOBJECT
   {
      this.Vector (OFFSET_MAX, dX, dY, dZ);

      return this;
   }

   // --- Orbit ---

   Orbit (dA: f64, dB: f64, tmPeriod: i64, tmOrigin: i64) : SNEEZE_ABI_MAPOBJECT
   {
      store<f64> (this.Pointer () + OFFSET_A,      dA);
      store<f64> (this.Pointer () + OFFSET_B,      dB);
      store<i64> (this.Pointer () + OFFSET_PERIOD, tmPeriod);
      store<i64> (this.Pointer () + OFFSET_ORIGIN, tmOrigin);

      return this;
   }

   // --- Properties (set as a unit, one call per class; dwColor is 0xRRGGBB,
   //     packed into fColor's bits - the engine reads the bits as the color) ---

   Properties_Celestial (fMass: f32, fGravity: f32, dwColor: u32, fBrightness: f32, fReflectivity: f32) : SNEEZE_ABI_MAPOBJECT
   {
      store<f32> (this.Pointer () + OFFSET_MASS,         fMass);
      store<f32> (this.Pointer () + OFFSET_GRAVITY,      fGravity);
      store<f32> (this.Pointer () + OFFSET_COLOR,        reinterpret<f32> (dwColor));
      store<f32> (this.Pointer () + OFFSET_BRIGHTNESS,   fBrightness);
      store<f32> (this.Pointer () + OFFSET_REFLECTIVITY, fReflectivity);

      return this;
   }

   // A light overlays the celestial region: fOpeningAngle/fFalloffAngle occupy
   // the fMass/fGravity bytes (degrees; spot only), sharing fColor/fBrightness.
   Properties_Light (fOpeningAngle: f32, fFalloffAngle: f32, dwColor: u32, fBrightness: f32) : SNEEZE_ABI_MAPOBJECT
   {
      store<f32> (this.Pointer () + OFFSET_MASS,       fOpeningAngle);
      store<f32> (this.Pointer () + OFFSET_GRAVITY,    fFalloffAngle);
      store<f32> (this.Pointer () + OFFSET_COLOR,      reinterpret<f32> (dwColor));
      store<f32> (this.Pointer () + OFFSET_BRIGHTNESS, fBrightness);

      return this;
   }

   // --- Wire access ---

   Composed_Parent () : u64 { return load<u64> (this.Pointer () + OFFSET_COMPOSED_PARENT); }

   Pointer () : usize { return changetype<usize> (this.m_aByte); }

   private Vector (nField: usize, dX: f64, dY: f64, dZ: f64) : void
   {
      store<f64> (this.Pointer () + nField,      dX);
      store<f64> (this.Pointer () + nField +  8, dY);
      store<f64> (this.Pointer () + nField + 16, dZ);
   }
}
