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

// The wire-format test guest. It exercises every subsystem once and reports what
// it reads back through CONSOLE, so test/host.mjs can assert on both directions:
// the packets this module sends, and the values it decodes from what the mock
// host writes into guest memory.

import * as SNEEZE from "../../assembly/index";

class TEST_MODULE extends SNEEZE.INSTANCE
{
   Init () : void
   {
      // No fabric yet at Init; nothing to say until Open.
   }

   Open (pHost: SNEEZE.HOST) : void
   {
      let pConsole = pHost.Console ();

      pConsole.Log ("hello from wasm");
      pConsole.Log ("sdk " + SNEEZE.getSDKVersion ());
      pConsole.Assert (false, "assert message");
      pConsole.Group ("group");
      pConsole.Group_End ();

      this.Storage (pHost);
      this.Data (pHost);
      this.Services (pHost);
      this.Fabric (pHost);
      this.Chrono (pHost);
      this.Network (pHost);
      this.Socket (pHost);
      this.Snapshot (pHost);

      pHost.Timer ().Set (250, SNEEZE.eSNEEZE_ABI_TIMER_UNIT.kSNEEZE_ABI_TIMER_UNIT_MS, 0xDEADBEEF);
      pHost.Timer ().Interval (16, SNEEZE.eSNEEZE_ABI_TIMER_UNIT.kSNEEZE_ABI_TIMER_UNIT_TICK, 7);
      pHost.Timer ().Clear (9);
   }

   Close (pHost: SNEEZE.HOST) : void
   {
      pHost.Console ().Log ("closed " + pHost.Index ().toString ());
   }

   Shutdown () : void
   {
   }

   Timer (pHost: SNEEZE.HOST, twTimerIx: u64, qwParam: u64) : void
   {
      pHost.Console ().Log ("timer " + twTimerIx.toString () + " " + qwParam.toString ());
   }

   // The completion the host sends after REQUEST::Send. Every getter is read
   // here, where the response exists, and the handle is closed at the end - the
   // guest owns it.
   Request (pHost: SNEEZE.HOST, pRequest: SNEEZE.REQUEST, bSuccess: bool) : void
   {
      let pConsole = pHost.Console ();

      pConsole.Log ("request " + pRequest.Index ().toString () + " success " + (bSuccess ? "1" : "0") + " state " + (<i32>pRequest.State ()).toString () + " status " + pRequest.Status ().toString () + " " + pRequest.Status_Text ());
      pConsole.Log ("request url " + pRequest.Url () + " size " + pRequest.Size ().toString () + " cached " + (pRequest.IsCached () ? "1" : "0") + " type " + pRequest.Content_Type ());
      pConsole.Log ("request header " + pRequest.Header ("content-length") + " all " + pRequest.Header_All () + " error [" + pRequest.Error () + "]");
      pConsole.Log ("request text " + pRequest.Text () + " bytes " + pRequest.Body ().length.toString ());
      pConsole.Log ("request close " + (pRequest.Close () ? "1" : "0"));
   }

   // The handshake finished, so this is the earliest a send can succeed - which
   // is why Socket () sends nothing itself.
   Socket_Opened (pHost: SNEEZE.HOST, pSocket: SNEEZE.SOCKET) : void
   {
      let pConsole = pHost.Console ();
      let aByte    = new Uint8Array (4);

      aByte[0] = 0xDE;
      aByte[1] = 0xAD;
      aByte[2] = 0xBE;
      aByte[3] = 0xEF;

      pConsole.Log ("socket opened " + pSocket.Index ().toString () + " state " + (<i32>pSocket.State ()).toString () + " url " + pSocket.Url () + " protocol " + pSocket.Protocol ());
      pConsole.Log ("socket send " + (pSocket.Send_Text ("{\"join\":\"lobby\"}") ? "1" : "0") + (pSocket.Send_Bytes (aByte) ? "1" : "0") + " buffered " + pSocket.Buffered ().toString ());
   }

   // A message is waiting. The callback carries its size and whether it is
   // binary, not its content: the message stays queued until this handler takes
   // it, so every one of these owes a Recv.
   Socket_Received (pHost: SNEEZE.HOST, pSocket: SNEEZE.SOCKET, bBinary: bool, nSize: i64) : void
   {
      let pConsole = pHost.Console ();

      if (bBinary)
      {
         let aByte = pSocket.Recv ();
         let sHex  = "";

         for (let nIz = 0; nIz < aByte.length; nIz++)
         {
            sHex += aByte[nIz].toString (16);
         }

         pConsole.Log ("socket binary " + nSize.toString () + " got " + aByte.length.toString () + " " + sHex);
      }
      else
      {
         pConsole.Log ("socket text " + nSize.toString () + " got " + pSocket.Recv_Text ());
      }
   }

   // The connection never came up. A Socket_Closed with code 1006 always follows,
   // and that is where the handle is freed - nothing to clean up here.
   Socket_Failed (pHost: SNEEZE.HOST, pSocket: SNEEZE.SOCKET) : void
   {
      pHost.Console ().Log ("socket failed " + pSocket.Index ().toString () + " [" + pSocket.Error () + "]");
   }

   // Finished either way. The handle is still readable here, which is the point
   // of splitting Close from Free; Free is the mirror of Socket_Open.
   Socket_Closed (pHost: SNEEZE.HOST, pSocket: SNEEZE.SOCKET, wCode: i32, bClean: bool) : void
   {
      let pConsole = pHost.Console ();

      pConsole.Log ("socket closed " + pSocket.Index ().toString () + " code " + wCode.toString () + " clean " + (bClean ? "1" : "0"));
      pConsole.Log ("socket free " + (pSocket.Free () ? "1" : "0"));
   }

   private Storage (pHost: SNEEZE.HOST) : void
   {
      let pStorage = pHost.Storage ();
      let eScope   = SNEEZE.eSNEEZE_ABI_SILO_SCOPE.kSNEEZE_ABI_SILO_SCOPE_PERMANENT_CONTAINER;

      pStorage.Set (eScope, "seat/count", "4");
      pStorage.Has (eScope, "seat/count");
      pStorage.Remove (eScope, "seat/spare");

      let sValue = pStorage.Get (eScope, "seat/count");

      pHost.Console ().Log ("storage " + (sValue == null ? "(null)" : sValue));
   }

   private Data (pHost: SNEEZE.HOST) : void
   {
      let pData = pHost.Data ();

      pData.Has ("Stool/Height");

      let sValue = pData.Get ("Stool/Height");

      pHost.Console ().Log ("data " + (sValue == null ? "(null)" : sValue));
   }

   private Services (pHost: SNEEZE.HOST) : void
   {
      let pServices = pHost.Services ();

      pServices.Has ("Chat");

      let sValue = pServices.Get ("Chat");

      pHost.Console ().Log ("services " + (sValue == null ? "(null)" : sValue));
   }

   private Fabric (pHost: SNEEZE.HOST) : void
   {
      let pFabric = pHost.Fabric ();
      let pRoot   = SNEEZE.SNEEZE_ABI_MAPOBJECT.Physical ();

      pRoot.Name ("Stool").Reference ("assets/Stool.glb").Position (1.0, 2.0, 3.0).Scale (2.5).Type (12).Subtype (3);

      let pNode = pFabric.Node_Root (pRoot);

      pHost.Console ().Log ("node " + pNode.Composed ().toString () + " class " + pNode.Class ().toString () + " ix " + pNode.ObjectIx ().toString () + " valid " + (pNode.IsValid () ? "1" : "0"));

      pNode.Position (4.0, 5.0, 6.0);
      pNode.Rotation (0.0, 0.0, 0.0, 1.0);
      pNode.Scale (3.0);
      pNode.Scale_Axes (1.0, 2.0, 3.0);
      pNode.Bound (10.0, 11.0, 12.0);
      pNode.Name ("Stool_Renamed");
      pNode.Resource ("assets/Stool_2.glb");
      pNode.Panel ("<rml/>");

      let pChild = SNEEZE.SNEEZE_ABI_MAPOBJECT.Light ();

      pChild.Parent (73, 5).ObjectIx (9).Properties_Light (30.0, 45.0, 0xFF8800, 2.0);
      pFabric.Node_Open (pChild);

      let pCelestial = SNEEZE.SNEEZE_ABI_MAPOBJECT.Celestial ();

      pCelestial.Orbit (1.5, 2.5, 64000, 128).Properties_Celestial (5.0, 9.8, 0x00FF00, 1.0, 0.5).Bound (7.0, 8.0, 9.0).Scale_Axes (2.0, 3.0, 4.0).Rotation (0.1, 0.2, 0.3, 0.4);
      pFabric.Node_Open (pCelestial);

      pFabric.Node_Map_Data ("Data/Map");
      pFabric.Node_Close (pNode);

      // The two ways to hand the fabric to a map service: a struct we filled
      // ourselves, and a service the host reads from the manifest by name.
      let pService = SNEEZE.MAP_SERVICE.New ();

      pService.Namespace ("rp1").Service ("map").Connect ("wss://map.rp1.com").RootUrl ("https://cdn.rp1.com").Auth (true).Class (73).ObjectIx (5);

      pHost.Console ().Log ("map service " + (pFabric.Node_Map_Service (pService) ? "1" : "0") + (pFabric.Node_Map_Service_Ex ("Chat") ? "1" : "0"));
   }

   private Chrono (pHost: SNEEZE.HOST) : void
   {
      let pConsole = pHost.Console ();
      let pChrono  = pHost.Chrono ();

      pConsole.Log ("time " + pChrono.Time ().toString () + " date " + pChrono.Date ().toString ());

      let pMoment = pChrono.Now ();

      pConsole.Log ("iso " + pMoment.String_Iso ());
      pConsole.Log ("utc " + pMoment.Year_Utc ().toString () + "/" + pMoment.Month_Utc ().toString () + "/" + pMoment.Day_Utc ().toString () + " " + pMoment.Hour_Utc ().toString () + ":" + pMoment.Minute_Utc ().toString () + ":" + pMoment.Second_Utc ().toString () + " ms " + pMoment.Milli_Utc ().toString () + " tick " + pMoment.Tick_Utc ().toString () + " weekday " + pMoment.Weekday_Utc ().toString ());
      pConsole.Log ("local " + pMoment.Year ().toString () + "/" + pMoment.Month ().toString () + "/" + pMoment.Day ().toString () + " " + pMoment.Hour ().toString () + ":" + pMoment.Minute ().toString () + ":" + pMoment.Second ().toString () + " ms " + pMoment.Milli ().toString () + " zone " + pMoment.Zone_Offset ().toString ());
      pConsole.Log ("scalars " + pMoment.Time ().toString () + " " + pMoment.Date ().toString () + " valid " + (pMoment.IsValid () ? "1" : "0"));

      pMoment.Year_Set (2027);
      pMoment.Milli_Utc_Set (250);
      pMoment.Date_Set (1000);

      SNEEZE.MOMENT.From_Time (64);
      SNEEZE.MOMENT.From_Date (1000);
      SNEEZE.MOMENT.From_Parts (2026, 7, 4, 12, 30, 15, SNEEZE.eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC);
      SNEEZE.MOMENT.Parse ("2026-08-04T23:36:51Z", SNEEZE.eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC);

      pConsole.Log ("format " + pMoment.Format (SNEEZE.eSNEEZE_ABI_CHRONO_ZONE.kSNEEZE_ABI_CHRONO_ZONE_UTC, "%Y"));

      let pPerformance = pHost.Performance ();

      pConsole.Log ("performance " + pPerformance.Now ().toString ());
      pPerformance.Origin ();
   }

   // Two requests: a configured GET, and a POST carrying a body. Nothing is read
   // here - the answer arrives at INSTANCE::Request.
   private Network (pHost: SNEEZE.HOST) : void
   {
      let pConsole = pHost.Console ();
      let pNetwork = pHost.Network ();

      let pGet = pNetwork.Request_Open (SNEEZE.eSNEEZE_ABI_REQUEST_VERB.kSNEEZE_ABI_REQUEST_VERB_GET, "api/state");

      pGet.Header_Set ("accept", "application/json");
      pGet.Timeout_Set (5000);

      pConsole.Log ("request open " + pGet.Index ().toString () + " valid " + (pGet.IsValid () ? "1" : "0") + " send " + (pGet.Send () ? "1" : "0"));

      let pPost = pNetwork.Request_Open_Ex (SNEEZE.eSNEEZE_ABI_REQUEST_VERB.kSNEEZE_ABI_REQUEST_VERB_POST, "api/seat", "sha256-abc");

      pConsole.Log ("request post " + pPost.Index ().toString () + " send " + (pPost.Send_Text ("{\"seat\":4}") ? "1" : "0") + " abort " + (pPost.Abort () ? "1" : "0"));
   }

   // One socket that will connect and one that will fail, plus the send that is
   // refused because the handshake has not finished yet.
   private Socket (pHost: SNEEZE.HOST) : void
   {
      let pConsole = pHost.Console ();
      let pNetwork = pHost.Network ();

      let pSocket = pNetwork.Socket_Open_Ex ("wss://echo.rp1.com/socket", "testapi.v1");

      pConsole.Log ("socket open " + pSocket.Index ().toString () + " valid " + (pSocket.IsValid () ? "1" : "0") + " early " + (pSocket.Send_Text ("too early") ? "1" : "0"));

      let pBad = pNetwork.Socket_Open ("wss://nowhere.invalid/socket");

      pConsole.Log ("socket bad " + pBad.Index ().toString () + " close " + (pBad.Close_Ex (1001, "going away") ? "1" : "0"));
   }

   private Snapshot (pHost: SNEEZE.HOST) : void
   {
      let pConsole   = pHost.Console ();
      let pResource  = pHost.Resource ();
      let pContainer = pHost.Container ();
      let pSignature = pHost.Signature ();
      let pAgent     = pHost.Agent ();
      let pLocation  = pHost.Location ();

      pConsole.Log ("resource " + pResource.Id ().toString () + " " + pResource.Name ());
      pConsole.Log ("container " + pContainer.DisplayName () + " org " + pContainer.DisplayOrganization () + " trust " + pContainer.Trust ().toString () + " persona " + pContainer.Persona () + " fingerprint " + pContainer.Fingerprint ());
      pConsole.Log ("signature " + pSignature.Algorithm () + " " + (pSignature.IsValid () ? "1" : "0") + (pSignature.IsChainTrusted () ? "1" : "0") + (pSignature.IsChainExpired () ? "1" : "0"));
      pConsole.Log ("agent " + pAgent.Browser_Name () + " " + pAgent.Browser_Version () + " " + pAgent.Engine_Name () + " " + pAgent.Platform () + " " + pAgent.Language ());
      pConsole.Log ("location " + pLocation.Protocol () + " " + pLocation.Host () + " " + pLocation.Pathname () + " " + pLocation.Origin ());

      let aModule = pHost.Modules ();

      for (let nIz = 0; nIz < aModule.length; nIz++)
      {
         pConsole.Log ("module " + aModule[nIz].Url () + " " + aModule[nIz].Hash ());
      }
   }
}

SNEEZE.Instance_Register (new TEST_MODULE ());

export function Init     ()                                          : void { SNEEZE.Init (); }
export function Open     (twFabricIx: u64, nOffset: i32, nSize: i32) : void { SNEEZE.Open (twFabricIx, nOffset, nSize); }
export function Close    (twFabricIx: u64)                           : void { SNEEZE.Close (twFabricIx); }
export function Shutdown ()                                          : void { SNEEZE.Shutdown (); }
export function Alloc    (nSize: i32)                                : i32  { return SNEEZE.Alloc (nSize); }
export function Free     (nOffset: i32, nSize: i32)                  : void { SNEEZE.Free (nOffset, nSize); }
export function Notify   (nOffset: i32, nSize: i32)                  : i64  { return SNEEZE.Notify (nOffset, nSize); }
