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

// The typed API surface: HOST and its subsystem views (CONSOLE, STORAGE, SCENE,
// FABRIC, ...) plus NODE. Each view is a thin handle that packs and sends the
// matching packet. Everything hangs off a HOST.

import { kSNEEZE_ABI_TYPE_CONSOLE, kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_TYPE_DATA, kSNEEZE_ABI_TYPE_SCENE, kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_TYPE_PERFORMANCE, kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_TYPE_SERVICES, kSNEEZE_ABI_TYPE_NETWORK } from "./abi";
import { kSNEEZE_ABI_METHOD_CONSOLE_LOG, kSNEEZE_ABI_METHOD_CONSOLE_DEBUG, kSNEEZE_ABI_METHOD_CONSOLE_INFO, kSNEEZE_ABI_METHOD_CONSOLE_WARN, kSNEEZE_ABI_METHOD_CONSOLE_ERROR, kSNEEZE_ABI_METHOD_CONSOLE_ASSERT, kSNEEZE_ABI_METHOD_CONSOLE_GROUP, kSNEEZE_ABI_METHOD_CONSOLE_GROUP_COLLAPSED, kSNEEZE_ABI_METHOD_CONSOLE_GROUP_END, kSNEEZE_ABI_METHOD_CONSOLE_COUNT, kSNEEZE_ABI_METHOD_CONSOLE_COUNT_RESET, kSNEEZE_ABI_METHOD_CONSOLE_TIME, kSNEEZE_ABI_METHOD_CONSOLE_TIME_END, kSNEEZE_ABI_METHOD_CONSOLE_TIME_LOG } from "./abi";
import { kSNEEZE_ABI_METHOD_STORAGE_HAS, kSNEEZE_ABI_METHOD_STORAGE_GET, kSNEEZE_ABI_METHOD_STORAGE_SET, kSNEEZE_ABI_METHOD_STORAGE_REMOVE } from "./abi";
import { kSNEEZE_ABI_METHOD_DATA_HAS, kSNEEZE_ABI_METHOD_DATA_GET } from "./abi";
import { kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_SERVICE, kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_SERVICE_EX, kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_DATA, kSNEEZE_ABI_METHOD_FABRIC_NODE_ROOT, kSNEEZE_ABI_METHOD_FABRIC_NODE_OPEN, kSNEEZE_ABI_METHOD_FABRIC_NODE_CLOSE } from "./abi";
import { kSNEEZE_ABI_METHOD_SERVICES_HAS, kSNEEZE_ABI_METHOD_SERVICES_GET } from "./abi";
import { kSNEEZE_ABI_METHOD_NETWORK_REQUEST_OPEN, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_SET, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_TIMEOUT_SET, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_SEND, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_ABORT, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_CLOSE, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATE, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATUS, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATUS_TEXT, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_URL, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_GET, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_ALL, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_BODY, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_SIZE, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_CONTENT_TYPE, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_ERROR, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_IS_CACHED } from "./abi";
import { kSNEEZE_ABI_METHOD_NETWORK_SOCKET_OPEN, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_SEND_TEXT, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_SEND_BINARY, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_CLOSE, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_STATE, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_BUFFERED, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_PROTOCOL, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_URL, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_RECV, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_ERROR, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_FREE } from "./abi";
import { kSNEEZE_ABI_METHOD_NETWORK_IO_OPEN, kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_TEXT, kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_BINARY, kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_TEXT_EX, kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_BINARY_EX, kSNEEZE_ABI_METHOD_NETWORK_IO_CLOSE, kSNEEZE_ABI_METHOD_NETWORK_IO_STATE, kSNEEZE_ABI_METHOD_NETWORK_IO_BUFFERED, kSNEEZE_ABI_METHOD_NETWORK_IO_URL, kSNEEZE_ABI_METHOD_NETWORK_IO_RECV_EVENT, kSNEEZE_ABI_METHOD_NETWORK_IO_RECV, kSNEEZE_ABI_METHOD_NETWORK_IO_RECV_ACK, kSNEEZE_ABI_METHOD_NETWORK_IO_ERROR, kSNEEZE_ABI_METHOD_NETWORK_IO_FREE } from "./abi";
import { kSNEEZE_ABI_METHOD_NODE_POSITION, kSNEEZE_ABI_METHOD_NODE_ROTATION, kSNEEZE_ABI_METHOD_NODE_SCALE, kSNEEZE_ABI_METHOD_NODE_SCALE_AXES, kSNEEZE_ABI_METHOD_NODE_BOUND, kSNEEZE_ABI_METHOD_NODE_NAME, kSNEEZE_ABI_METHOD_NODE_RESOURCE, kSNEEZE_ABI_METHOD_NODE_PANEL } from "./abi";
import { kSNEEZE_ABI_METHOD_CHRONO_TIME, kSNEEZE_ABI_METHOD_CHRONO_DATE } from "./abi";
import { kSNEEZE_ABI_METHOD_PERFORMANCE_NOW } from "./abi";
import { kSNEEZE_ABI_METHOD_TIMER_SET, kSNEEZE_ABI_METHOD_TIMER_CLEAR } from "./abi";
import { eSNEEZE_ABI_SILO_SCOPE, eSNEEZE_ABI_TIMER_UNIT, eSNEEZE_ABI_REQUEST_VERB, eSNEEZE_ABI_REQUEST_STATE, eSNEEZE_ABI_SOCKET_STATE, eSNEEZE_ABI_IO_STATE, Request_State_From_Value, Socket_State_From_Value, Io_State_From_Value } from "./abi";
import { SNEEZE_OBJECTIX_CLASS, SNEEZE_OBJECTIX_INDEX, SNEEZE_OBJECTIX_ERROR } from "./abi";
import { PACKET } from "./ffi";
import { SNEEZE_ABI_MAPOBJECT } from "./mapobject";
import { MAP_SERVICE } from "./mapservice";
import { MOMENT } from "./moment";
import { LOCATION, RESOURCE, CONTAINER, SIGNATURE, AGENT, MODULE, Snapshot } from "./snapshot";

// ---------------------------------------------------------------------------
// HOST - the root handle: the browser host as the guest module sees it. The SDK
// allocates one per fabric at Open and hands your INSTANCE the same HOST until
// after Close. Every subsystem view is reached through it. Scene node
// construction lives on the FABRIC view (Fabric ()).
// ---------------------------------------------------------------------------

export class HOST
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   static New (twFabricIx: u64) : HOST { return new HOST (twFabricIx); }

   Index () : u64 { return this.m_twFabricIx; }

   Console     () : CONSOLE     { return new CONSOLE     (this.m_twFabricIx); }
   Storage     () : STORAGE     { return new STORAGE     (this.m_twFabricIx); }
   Scene       () : SCENE       { return new SCENE       (this.m_twFabricIx); }
   Fabric      () : FABRIC      { return new FABRIC      (this.m_twFabricIx); }
   Data        () : DATA        { return new DATA        (this.m_twFabricIx); }
   Services    () : SERVICES    { return new SERVICES    (this.m_twFabricIx); }
   Chrono      () : CHRONO      { return new CHRONO      (this.m_twFabricIx); }
   Performance () : PERFORMANCE { return new PERFORMANCE (this.m_twFabricIx); }
   Timer       () : TIMER       { return new TIMER       (this.m_twFabricIx); }
   Network     () : NETWORK     { return new NETWORK     (this.m_twFabricIx); }

   // Typed read-only views over the private Open snapshot. LOCATION is built from
   // the resource reference; the rest hand back their section directly.
   Location  () : LOCATION      { return LOCATION.New (Snapshot ().Resource.Reference ()); }
   Resource  () : RESOURCE      { return Snapshot ().Resource; }
   Signature () : SIGNATURE     { return Snapshot ().Signature; }
   Agent     () : AGENT         { return Snapshot ().Agent; }
   Container () : CONTAINER     { return Snapshot ().Container; }
   Modules   () : Array<MODULE> { return Snapshot ().Modules; }
}

// ---------------------------------------------------------------------------
// CONSOLE - developer console, forwarded to the container's stream.
// ---------------------------------------------------------------------------

export class CONSOLE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   private Message (wMethod: u16, sText: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CONSOLE, wMethod);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text (sText);

      pPacket.Send ();
   }

   Log             (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_LOG,             sText); }
   Debug           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_DEBUG,           sText); }
   Info            (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_INFO,            sText); }
   Warn            (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_WARN,            sText); }
   Error           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_ERROR,           sText); }
   Group           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_GROUP,           sText); }
   Group_Collapsed (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_GROUP_COLLAPSED, sText); }
   Count           (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_COUNT,           sText); }
   Count_Reset     (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_COUNT_RESET,     sText); }
   Time            (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_TIME,            sText); }
   Time_End        (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_TIME_END,        sText); }
   Time_Log        (sText: string) : void { this.Message (kSNEEZE_ABI_METHOD_CONSOLE_TIME_LOG,        sText); }

   Assert (bCondition: bool, sText: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CONSOLE, kSNEEZE_ABI_METHOD_CONSOLE_ASSERT);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (bCondition ? 1 : 0);
      pPacket.Write_Text   (sText);

      pPacket.Send ();
   }

   Group_End () : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CONSOLE, kSNEEZE_ABI_METHOD_CONSOLE_GROUP_END);

      pPacket.Write_Qword (this.m_twFabricIx);

      pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// STORAGE - persistent JSON document store. Values are JSON text in both
// directions. An empty path ("") addresses the scope's whole root document.
// ---------------------------------------------------------------------------

export class STORAGE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   Has (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_HAS);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);

      return pPacket.Send () != 0;
   }

   Set (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string, sJson: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_SET);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);
      pPacket.Write_Text   (sJson);

      return pPacket.Send () != 0;
   }

   Remove (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_REMOVE);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);

      return pPacket.Send () != 0;
   }

   // Reads the JSON value at sPath as text. Returns null for a missing or null
   // value. Sizes the buffer in one probe and, if needed, one exact re-read.
   Get (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string) : string | null
   {
      let sResult : string | null = null;
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Get_Into (eScope, sPath, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Get_Into (eScope, sPath, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }

   private Get_Into (eScope: eSNEEZE_ABI_SILO_SCOPE, sPath: string, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_STORAGE, kSNEEZE_ABI_METHOD_STORAGE_GET);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eScope);
      pPacket.Write_Text   (sPath);
      pPacket.Write_Bytes  (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// DATA - the fabric's read-only config "Data" tree. Values are JSON text. An
// empty path ("") addresses the whole document. The immutable analog of STORAGE:
// Has and Get only, no scope (the data belongs to the one fabric).
// ---------------------------------------------------------------------------

export class DATA
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   Has (sPath: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_DATA, kSNEEZE_ABI_METHOD_DATA_HAS);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sPath);

      return pPacket.Send () != 0;
   }

   // Reads the JSON value at sPath as text. Returns null for a missing or null
   // value. Sizes the buffer in one probe and, if needed, one exact re-read.
   Get (sPath: string) : string | null
   {
      let sResult : string | null = null;
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Get_Into (sPath, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Get_Into (sPath, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }

   private Get_Into (sPath: string, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_DATA, kSNEEZE_ABI_METHOD_DATA_GET);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sPath);
      pPacket.Write_Bytes (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// SERVICES - the fabric's declared services, read-only and on-demand, keyed by
// service name (the DATA model, one level by name rather than a dotted path). A
// service object may carry any fields the fabric author chose, so Get returns
// the named service's whole JSON object as text (null for an absent service) for
// the module to parse itself.
// ---------------------------------------------------------------------------

export class SERVICES
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   Has (sName: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_SERVICES, kSNEEZE_ABI_METHOD_SERVICES_HAS);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sName);

      return pPacket.Send () != 0;
   }

   // Reads the named service's whole JSON object as text. Returns null for an
   // absent service. Sizes the buffer in one probe and, if needed, one re-read.
   Get (sName: string) : string | null
   {
      let sResult : string | null = null;
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Get_Into (sName, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Get_Into (sName, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }

   private Get_Into (sName: string, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_SERVICES, kSNEEZE_ABI_METHOD_SERVICES_GET);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sName);
      pPacket.Write_Bytes (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// SCENE - scene-global state: ambient light, directional light, and background.
// Its methods are not implemented yet; this view exists so HOST::Scene () is
// ready for them. (The node-tree calls that used to live here have moved to
// FABRIC.)
// ---------------------------------------------------------------------------

export class SCENE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }
}

// ---------------------------------------------------------------------------
// FABRIC - the node-tree API on the fabric's container. The first two hand the
// fabric to a browser-assigned map service (after which the module no longer
// mutates its nodes directly); the rest are the guest-assigned node-tree calls.
// Reached through HOST::Fabric (). Method order matches sneeze_abi.h.
// ---------------------------------------------------------------------------

export class FABRIC
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Connects a map service from a caller-filled MAP_SERVICE (from the module's
   // own knowledge, or from HOST::Services ().Get (name) which it parses).
   // Returns true if the host accepted the connection request.
   Node_Map_Service (pService: MAP_SERVICE) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_SERVICE);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Bytes (pService.Pointer (), MAP_SERVICE.SIZE);

      return pPacket.Send () != 0;
   }

   // Connects a map service the host reads from the fabric's Services[name] and
   // fills the struct itself. Returns true if the host accepted the request.
   Node_Map_Service_Ex (sName: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_SERVICE_EX);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sName);

      return pPacket.Send () != 0;
   }

   // Builds the fabric's node tree from the MSF "Data" block at sPath (an empty
   // path is the "Data" object itself). Returns the created root node.
   Node_Map_Data (sPath: string) : NODE
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_METHOD_FABRIC_NODE_MAP_DATA);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sPath);

      return new NODE (<u64>pPacket.Send ());
   }

   // Creates the fabric's root node from a map object.
   Node_Root (pObject: SNEEZE_ABI_MAPOBJECT) : NODE
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_METHOD_FABRIC_NODE_ROOT);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Bytes (pObject.Pointer (), SNEEZE_ABI_MAPOBJECT.SIZE);

      return new NODE (<u64>pPacket.Send ());
   }

   // Creates a child node from a map object. The parent is taken from the map
   // object's own parent index (set via SNEEZE_ABI_MAPOBJECT::Parent), so any
   // parent index may be named directly - no parent NODE handle is required.
   Node_Open (pObject: SNEEZE_ABI_MAPOBJECT) : NODE
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_METHOD_FABRIC_NODE_OPEN);

      pPacket.Write_Bytes (pObject.Pointer (), SNEEZE_ABI_MAPOBJECT.SIZE);

      return new NODE (<u64>pPacket.Send ());
   }

   // Removes and deletes a node.
   Node_Close (pNode: NODE) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_FABRIC, kSNEEZE_ABI_METHOD_FABRIC_NODE_CLOSE);

      pPacket.Write_Qword (pNode.Composed ());

      return pPacket.Send () != 0;
   }
}

// ---------------------------------------------------------------------------
// NODE - a live scene object, mutated by its object index.
// ---------------------------------------------------------------------------

export class NODE
{
   private m_qwComposed : u64;

   constructor (qwComposed: u64)
   {
      this.m_qwComposed = qwComposed;
   }

   Composed () : u64 { return this.m_qwComposed; }
   Class    () : u16 { return SNEEZE_OBJECTIX_CLASS (this.m_qwComposed); }
   ObjectIx () : u64 { return SNEEZE_OBJECTIX_INDEX (this.m_qwComposed); }

   // True unless the creating call failed (SNEEZE_OBJECTIX_ERROR / zero).
   IsValid () : bool
   {
      return this.m_qwComposed != SNEEZE_OBJECTIX_ERROR  &&  this.m_qwComposed != 0;
   }

   Position (dX: f64, dY: f64, dZ: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_POSITION);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);

      pPacket.Send ();
   }

   Rotation (dX: f64, dY: f64, dZ: f64, dW: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_ROTATION);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);
      pPacket.Write_Double (dW);

      pPacket.Send ();
   }

   Scale (dScale: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_SCALE);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dScale);

      pPacket.Send ();
   }

   Scale_Axes (dX: f64, dY: f64, dZ: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_SCALE_AXES);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);

      pPacket.Send ();
   }

   Bound (dX: f64, dY: f64, dZ: f64) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_BOUND);

      pPacket.Write_Qword  (this.m_qwComposed);
      pPacket.Write_Double (dX);
      pPacket.Write_Double (dY);
      pPacket.Write_Double (dZ);

      pPacket.Send ();
   }

   Name (sName: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_NAME);

      pPacket.Write_Qword (this.m_qwComposed);
      pPacket.Write_Text  (sName);

      pPacket.Send ();
   }

   Resource (sUrl: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_RESOURCE);

      pPacket.Write_Qword (this.m_qwComposed);
      pPacket.Write_Text  (sUrl);

      pPacket.Send ();
   }

   // Sets a PANEL node's RML+CSS source (no effect on non-panel nodes).
   Panel (sRml: string) : void
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NODE, kSNEEZE_ABI_METHOD_NODE_PANEL);

      pPacket.Write_Qword (this.m_qwComposed);
      pPacket.Write_Text  (sRml);

      pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// CHRONO - the wall clock and the calendar (civil) logic behind a MOMENT. Bare
// scalars (Time/Date) skip the struct; Now and the MOMENT constructors fill one.
// All breakdown / formatting / parsing lives host-side; a MOMENT caches the
// result and is read locally.
// ---------------------------------------------------------------------------

export class CHRONO
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Current wall time as a tm scalar (1/64 s since 1601-01-01, UTC).
   Time () : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_TIME);

      pPacket.Write_Qword (this.m_twFabricIx);

      return pPacket.Send ();
   }

   // Current wall time as a dt scalar (Unix ms since 1970-01-01, UTC).
   Date () : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_CHRONO, kSNEEZE_ABI_METHOD_CHRONO_DATE);

      pPacket.Write_Qword (this.m_twFabricIx);

      return pPacket.Send ();
   }

   // Current wall time as a fully-populated MOMENT.
   Now () : MOMENT { return MOMENT.From_Now (this.m_twFabricIx); }
}

// ---------------------------------------------------------------------------
// PERFORMANCE - the monotonic high-resolution clock (JS performance). Now is a
// 100 ns count since a fixed origin; Origin is the wall MOMENT at that t0.
// ---------------------------------------------------------------------------

export class PERFORMANCE
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Monotonic elapsed time since the origin, in 100 ns units.
   Now () : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_PERFORMANCE, kSNEEZE_ABI_METHOD_PERFORMANCE_NOW);

      pPacket.Write_Qword (this.m_twFabricIx);

      return pPacket.Send ();
   }

   // The wall-clock MOMENT the monotonic origin was anchored to (JS timeOrigin).
   Origin () : MOMENT { return MOMENT.From_Origin (this.m_twFabricIx); }
}

// ---------------------------------------------------------------------------
// TIMER - one-shot (Set) and repeating (Interval) callbacks. Both return a
// twTimerIx (0 = failure) and echo qwParam on the Notify. The unit is ticks
// (1/64 s), milliseconds, or Hertz. The fire is delivered to INSTANCE::Timer.
// ---------------------------------------------------------------------------

export class TIMER
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Arms a one-shot timer. nValue is interpreted per eUnit.
   Set (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64) : u64
   {
      return this.Arm (nValue, eUnit, qwParam, false);
   }

   // Arms a repeating timer that re-fires every period until cleared.
   Interval (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64) : u64
   {
      return this.Arm (nValue, eUnit, qwParam, true);
   }

   // Disarms a timer by its id. Returns true if it was found.
   Clear (twTimerIx: u64) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_METHOD_TIMER_CLEAR);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Qword (twTimerIx);

      return pPacket.Send () != 0;
   }

   private Arm (nValue: i32, eUnit: eSNEEZE_ABI_TIMER_UNIT, qwParam: u64, bRepeat: bool) : u64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_TIMER, kSNEEZE_ABI_METHOD_TIMER_SET);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eUnit);
      pPacket.Write_Number (nValue);
      pPacket.Write_Qword  (qwParam);
      pPacket.Write_Number (bRepeat ? 1 : 0);

      return <u64>pPacket.Send ();
   }
}

// ---------------------------------------------------------------------------
// NETWORK - the fabric's window onto the network. It opens two kinds of object:
// a REQUEST per HTTP exchange (shaped like the browser's XMLHttpRequest) and a
// SOCKET per WebSocket connection (shaped like the browser's WebSocket).
//
// A request URL is resolved host-side against the fabric's own URL, so
// "api/state" means the fabric's folder. A socket URL is not - it must be an
// absolute ws:// or wss:// URL, the rule the browser's WebSocket applies.
// ---------------------------------------------------------------------------

export class NETWORK
{
   private m_twFabricIx : u64;

   constructor (twFabricIx: u64)
   {
      this.m_twFabricIx = twFabricIx;
   }

   // Opens one HTTP exchange. The returned REQUEST is invalid (IsValid false) if
   // the host refused, which happens when the URL is empty or the fabric is no
   // longer live.
   Request_Open (eVerb: eSNEEZE_ABI_REQUEST_VERB, sUrl: string) : REQUEST
   {
      return this.Request_Open_Ex (eVerb, sUrl, "");
   }

   // As Request_Open, but pins the response to a subresource-integrity hash
   // ("sha256-<hex>"); the request fails if the bytes do not match.
   Request_Open_Ex (eVerb: eSNEEZE_ABI_REQUEST_VERB, sUrl: string, sIntegrity: string) : REQUEST
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_OPEN);

      pPacket.Write_Qword  (this.m_twFabricIx);
      pPacket.Write_Number (eVerb);
      pPacket.Write_Text   (sUrl);
      pPacket.Write_Text   (sIntegrity);

      return new REQUEST (<u64>pPacket.Send ());
   }

   // Opens one WebSocket connection. The returned SOCKET is invalid (IsValid
   // false) if the host refused, which happens when the URL is not an absolute
   // ws:// or wss:// URL or the fabric is no longer live.
   Socket_Open (sUrl: string) : SOCKET
   {
      return this.Socket_Open_Ex (sUrl, "");
   }

   // As Socket_Open, but offers subprotocols, comma-separated in order of
   // preference.
   Socket_Open_Ex (sUrl: string, sProtocol: string) : SOCKET
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_OPEN);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sUrl);
      pPacket.Write_Text  (sProtocol);

      return new SOCKET (<u64>pPacket.Send ());
   }

   Io_Open (sUrl: string) : IO
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_IO_OPEN);

      pPacket.Write_Qword (this.m_twFabricIx);
      pPacket.Write_Text  (sUrl);

      return new IO (<u64>pPacket.Send ());
   }
}

// ---------------------------------------------------------------------------
// REQUEST - one HTTP exchange, shaped like the browser's XMLHttpRequest. Open
// one from HOST::Network, configure it, send it, and read the answer when
// INSTANCE::Request fires.
//
// Lifetime is the guest's: Close is the mirror of Request_Open and must be
// called, or the host keeps the response buffered for the fabric's life. A GET
// is cached like any other engine fetch; every other verb bypasses the cache.
// ---------------------------------------------------------------------------

export class REQUEST
{
   private m_twRequestIx : u64;

   constructor (twRequestIx: u64)
   {
      this.m_twRequestIx = twRequestIx;
   }

   static New (twRequestIx: u64) : REQUEST { return new REQUEST (twRequestIx); }

   Index () : u64 { return this.m_twRequestIx; }

   // True unless the opening call failed.
   IsValid () : bool { return this.m_twRequestIx != 0; }

   // Sets one request header. Before the send; ignored afterwards.
   Header_Set (sName: string, sValue: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_SET);

      pPacket.Write_Qword (this.m_twRequestIx);
      pPacket.Write_Text  (sName);
      pPacket.Write_Text  (sValue);

      return pPacket.Send () != 0;
   }

   // Caps this exchange at nMilli milliseconds. Before the send.
   Timeout_Set (nMilli: i32) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_TIMEOUT_SET);

      pPacket.Write_Qword  (this.m_twRequestIx);
      pPacket.Write_Number (nMilli);

      return pPacket.Send () != 0;
   }

   // Issues the request with no body - once per REQUEST.
   Send () : bool { return this.Issue (0, 0); }

   // Issues the request with a UTF-8 text body. Meaningless on a GET or HEAD.
   Send_Text (sText: string) : bool
   {
      let pBuffer = String.UTF8.encode (sText);

      return this.Issue (changetype<usize> (pBuffer), pBuffer.byteLength);
   }

   // Issues the request with a binary body. Meaningless on a GET or HEAD.
   Send_Bytes (aByte: Uint8Array) : bool
   {
      return this.Issue (aByte.dataStart, aByte.length);
   }

   // Stops delivery to this module. The handle stays alive to be read and closed.
   Abort () : bool { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_ABORT) != 0; }

   // Releases the handle and discards the response. The mirror of Request_Open.
   Close () : bool { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_CLOSE) != 0; }

   // Where the exchange stands, the analog of XHR's readyState.
   State () : eSNEEZE_ABI_REQUEST_STATE
   {
      return Request_State_From_Value (this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATE));
   }

   // The HTTP status, or 0 if the server never answered.
   Status () : i32 { return <i32>this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATUS); }

   // The response byte count.
   Size () : i64 { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_SIZE); }

   // True if the engine answered this from its cache instead of the network.
   IsCached () : bool { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_IS_CACHED) != 0; }

   // The reason phrase matching Status.
   Status_Text () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_STATUS_TEXT, null); }

   // The final URL, after any redirects.
   Url () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_URL, null); }

   // Every response header, as CRLF-separated "Name: value" lines.
   Header_All () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_ALL, null); }

   // The response's content type.
   Content_Type () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_CONTENT_TYPE, null); }

   // The transport error, empty on success. Not an HTTP status - a 404 is a
   // successful exchange with no error text.
   Error () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_ERROR, null); }

   // One response header by name, empty if absent.
   Header (sName: string) : string
   {
      return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_REQUEST_HEADER_GET, sName);
   }

   // The response body as text (XHR responseText).
   Text () : string
   {
      let aByte = this.Body ();

      return String.UTF8.decodeUnsafe (aByte.dataStart, <usize>aByte.length);
   }

   // The response body. Bodies are the one read that can be megabytes, so this
   // asks for the size first (a zero-length buffer is a size query the host
   // answers without writing) and then reads it exactly, rather than probing
   // into a small buffer the way the header-sized strings above do.
   Body () : Uint8Array
   {
      return Block_Read (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_BODY, this.m_twRequestIx);
   }

   // The shape shared by every handle-only scalar read (state/status/size/cached).
   private Scalar (wMethod: u16) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twRequestIx);

      return pPacket.Send ();
   }

   // The send, with an optional body the three public forms supply differently.
   private Issue (nOffset: usize, nLength: i32) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_REQUEST_SEND);

      pPacket.Write_Qword (this.m_twRequestIx);
      pPacket.Write_Bytes (nOffset, nLength);

      return pPacket.Send () != 0;
   }

   // One out-buffer read. sName carries the header name for HEADER_GET and is
   // null for every other read, which takes no argument beyond the handle.
   private Value_Into (wMethod: u16, sName: string | null, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twRequestIx);

      if (sName != null)
      {
         pPacket.Write_Text (<string>sName);
      }

      pPacket.Write_Bytes (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }

   // The STORAGE::Get dance: one probe into a small buffer, then one exact
   // re-read if the value did not fit. Every string read this way is
   // header-sized, so the probe almost always wins.
   private Value_Get (wMethod: u16, sName: string | null) : string
   {
      let sResult = "";
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Value_Into (wMethod, sName, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Value_Into (wMethod, sName, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }
}

// ---------------------------------------------------------------------------
// SOCKET - one WebSocket connection, shaped like the browser's. Open one from
// HOST::Network, then let the four INSTANCE hooks drive it: Socket_Opened,
// Socket_Received, Socket_Failed, Socket_Closed.
//
// Two calls end a socket, and they are not the same one. Close runs the closing
// handshake and leaves the handle readable, so a guest can still ask what the
// close code was. Free is the mirror of Socket_Open and must be called, or the
// host holds the connection for the fabric's life.
//
// Every Socket_Received must be followed by a Recv: a message stays queued until
// it is taken, and a guest that stops taking them eventually overflows the
// queue, after which messages are dropped and Error says so.
// ---------------------------------------------------------------------------

export class SOCKET
{
   private m_twSocketIx : u64;

   constructor (twSocketIx: u64)
   {
      this.m_twSocketIx = twSocketIx;
   }

   static New (twSocketIx: u64) : SOCKET { return new SOCKET (twSocketIx); }

   Index () : u64 { return this.m_twSocketIx; }

   // True unless the opening call failed.
   IsValid () : bool { return this.m_twSocketIx != 0; }

   // Sends a UTF-8 text frame. Refused unless the socket is OPEN.
   Send_Text (sText: string) : bool
   {
      let pBuffer = String.UTF8.encode (sText);

      return this.Issue (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_SEND_TEXT, changetype<usize> (pBuffer), pBuffer.byteLength);
   }

   // Sends a binary frame. Refused unless the socket is OPEN.
   Send_Bytes (aByte: Uint8Array) : bool
   {
      return this.Issue (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_SEND_BINARY, aByte.dataStart, aByte.length);
   }

   // Runs the closing handshake with a normal-closure code and no reason.
   Close () : bool { return this.Close_Ex (1000, ""); }

   // Runs the closing handshake with a specific code and reason (the protocol
   // caps the reason at 123 bytes).
   Close_Ex (wCode: i32, sReason: string) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_CLOSE);

      pPacket.Write_Qword  (this.m_twSocketIx);
      pPacket.Write_Number (wCode);
      pPacket.Write_Text   (sReason);

      return pPacket.Send () != 0;
   }

   // Releases the handle. The mirror of Socket_Open.
   Free () : bool { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_FREE) != 0; }

   // Where the connection stands, mirroring WebSocket.readyState.
   State () : eSNEEZE_ABI_SOCKET_STATE
   {
      return Socket_State_From_Value (this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_STATE));
   }

   // Bytes handed to the socket but not yet on the wire (bufferedAmount).
   Buffered () : i64 { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_BUFFERED); }

   // The socket's URL, known from the moment it opens.
   Url () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_URL); }

   // The negotiated subprotocol - empty until the socket opens, and empty after
   // if none was agreed.
   Protocol () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_PROTOCOL); }

   // The last error, empty unless something failed.
   Error () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_SOCKET_ERROR); }

   // Takes the head of the receive queue as text.
   Recv_Text () : string
   {
      let aByte = this.Recv ();

      return String.UTF8.decodeUnsafe (aByte.dataStart, <usize>aByte.length);
   }

   // Takes the head of the receive queue, empty when nothing is waiting. A
   // message is only taken once it has somewhere to fit, so asking the size
   // first is not merely an optimization - it is what keeps a message that would
   // not fit from being consumed and lost.
   Recv () : Uint8Array
   {
      return Block_Read (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_SOCKET_RECV, this.m_twSocketIx);
   }

   // The three shapes every socket method past the open takes, mirroring
   // REQUEST's: a handle-only scalar, a frame send, and an out-buffer read.
   private Scalar (wMethod: u16) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twSocketIx);

      return pPacket.Send ();
   }

   private Issue (wMethod: u16, nOffset: usize, nLength: i32) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twSocketIx);
      pPacket.Write_Bytes (nOffset, nLength);

      return pPacket.Send () != 0;
   }

   private Value_Into (wMethod: u16, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twSocketIx);
      pPacket.Write_Bytes (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }

   // The probe-then-reread string read, as REQUEST does it.
   private Value_Get (wMethod: u16) : string
   {
      let sResult = "";
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Value_Into (wMethod, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Value_Into (wMethod, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }
}

// ---------------------------------------------------------------------------
// IO - one Socket.IO connection. The host runs official socket.io-client.
// Emit is fire-and-forget; Emit_Ex requests an ack and echoes qwParam on
// Io_Acked. Recv_Event then Recv drain the event queue; Recv_Ack drains the
// ack queue. Close disconnects; Free retires the handle.
// ---------------------------------------------------------------------------

export class IO
{
   private m_twIoIx : u64;

   constructor (twIoIx: u64)
   {
      this.m_twIoIx = twIoIx;
   }

   static New (twIoIx: u64) : IO { return new IO (twIoIx); }

   Index   () : u64  { return this.m_twIoIx; }
   IsValid () : bool { return this.m_twIoIx != 0; }

   Emit_Text (sEvent: string, sText: string) : bool
   {
      let pBuffer = String.UTF8.encode (sText);

      return this.Issue (kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_TEXT, sEvent, changetype<usize> (pBuffer), pBuffer.byteLength, false, 0);
   }

   Emit_Bytes (sEvent: string, aByte: Uint8Array) : bool
   {
      return this.Issue (kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_BINARY, sEvent, aByte.dataStart, aByte.length, false, 0);
   }

   Emit_Text_Ex (sEvent: string, sText: string, qwParam: u64) : bool
   {
      let pBuffer = String.UTF8.encode (sText);

      return this.Issue (kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_TEXT_EX, sEvent, changetype<usize> (pBuffer), pBuffer.byteLength, true, qwParam);
   }

   Emit_Bytes_Ex (sEvent: string, aByte: Uint8Array, qwParam: u64) : bool
   {
      return this.Issue (kSNEEZE_ABI_METHOD_NETWORK_IO_EMIT_BINARY_EX, sEvent, aByte.dataStart, aByte.length, true, qwParam);
   }

   Close () : bool { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_IO_CLOSE) != 0; }
   Free  () : bool { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_IO_FREE) != 0; }

   State () : eSNEEZE_ABI_IO_STATE
   {
      return Io_State_From_Value (this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_IO_STATE));
   }

   Buffered   () : i64    { return this.Scalar (kSNEEZE_ABI_METHOD_NETWORK_IO_BUFFERED); }
   Url        () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_IO_URL); }
   Error      () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_IO_ERROR); }
   Recv_Event () : string { return this.Value_Get (kSNEEZE_ABI_METHOD_NETWORK_IO_RECV_EVENT); }

   Recv_Text () : string
   {
      let aByte = this.Recv ();

      return String.UTF8.decodeUnsafe (aByte.dataStart, <usize>aByte.length);
   }

   Recv_Ack_Text () : string
   {
      let aByte = this.Recv_Ack ();

      return String.UTF8.decodeUnsafe (aByte.dataStart, <usize>aByte.length);
   }

   Recv     () : Uint8Array { return Block_Read (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_IO_RECV,     this.m_twIoIx); }
   Recv_Ack () : Uint8Array { return Block_Read (kSNEEZE_ABI_TYPE_NETWORK, kSNEEZE_ABI_METHOD_NETWORK_IO_RECV_ACK, this.m_twIoIx); }

   private Scalar (wMethod: u16) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twIoIx);

      return pPacket.Send ();
   }

   private Issue (wMethod: u16, sEvent: string, nOffset: usize, nLength: i32, bAck: bool, qwParam: u64) : bool
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twIoIx);
      pPacket.Write_Text  (sEvent);
      pPacket.Write_Bytes (nOffset, nLength);

      if (bAck)
      {
         pPacket.Write_Qword (qwParam);
      }

      return pPacket.Send () != 0;
   }

   private Value_Into (wMethod: u16, aByte: StaticArray<u8>) : i64
   {
      let pPacket = new PACKET (kSNEEZE_ABI_TYPE_NETWORK, wMethod);

      pPacket.Write_Qword (this.m_twIoIx);
      pPacket.Write_Bytes (changetype<usize> (aByte), aByte.length);

      return pPacket.Send ();
   }

   private Value_Get (wMethod: u16) : string
   {
      let sResult = "";
      let aByte   = new StaticArray<u8> (256);
      let nProbe  = this.Value_Into (wMethod, aByte);

      if (nProbe > 0)
      {
         let nSizeNeeded = <i32>nProbe;
         let bValid      = true;

         if (nSizeNeeded > aByte.length)
         {
            aByte = new StaticArray<u8> (nSizeNeeded);
            let nAgain = this.Value_Into (wMethod, aByte);

            if (nAgain > 0) { nSizeNeeded = <i32>nAgain; }
            else            { bValid      = false; }
         }

         if (bValid)
         {
            let nCount = nSizeNeeded < aByte.length ? nSizeNeeded : aByte.length;

            sResult = String.UTF8.decodeUnsafe (changetype<usize> (aByte), <usize>nCount);
         }
      }

      return sResult;
   }
}

// Size-then-read for the two block getters that can be large (a response body
// and a socket message). A zero-length buffer is a size query the host answers
// without writing anything, and for a socket message it is also what keeps the
// message queued until a buffer that fits it arrives.
function Block_Read (wType: u16, wMethod: u16, twHandle: u64) : Uint8Array
{
   let aResult = new Uint8Array (0);
   let nNeeded = Block_Into (wType, wMethod, twHandle, 0, 0);

   if (nNeeded > 0)
   {
      let aByte = new Uint8Array (<i32>nNeeded);
      let nRead = Block_Into (wType, wMethod, twHandle, aByte.dataStart, aByte.length);

      // Neither block can grow between the two calls (the host snapshots a body
      // on completion, and a queued message is immutable), so a short read means
      // the handle went away underneath us.
      if (nRead > 0)
      {
         aResult = <i32>nRead < aByte.length ? aByte.subarray (0, <i32>nRead) : aByte;
      }
   }

   return aResult;
}

function Block_Into (wType: u16, wMethod: u16, twHandle: u64, nOffset: usize, nLength: i32) : i64
{
   let pPacket = new PACKET (wType, wMethod);

   pPacket.Write_Qword (twHandle);
   pPacket.Write_Bytes (nOffset, nLength);

   return pPacket.Send ();
}
