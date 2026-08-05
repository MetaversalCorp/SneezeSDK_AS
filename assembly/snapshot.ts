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

// The typed snapshot views. The engine pushes one immutable JSON document at
// Open; the SDK parses it once (privately) into SNAPSHOT_DATA and exposes each
// section as a read-only view class reached through the FABRIC handle
// (RESOURCE / CONTAINER / SIGNATURE / AGENT / SERVICE / MODULE), plus LOCATION,
// a URL parser derived from RESOURCE's reference. A module never touches the
// raw JSON: fields are private, read through getter methods. Every field is
// defaulted, so a missing, partial, or rearranged blob yields empty values
// rather than a failure.

import { kSNEEZE_ABI_TRUST_EXPIRED } from "./abi";
import { JSON_READER, JSON_VALUE, Text_To_Qword } from "./json";

// ---------------------------------------------------------------------------
// RESOURCE - the launching resource (the attaching node's map object). Id is a
// decimal string on the wire (a u64 on the host, beyond JSON's safe range).
// LOCATION derives from sReference (not exposed directly - it is Location.Href).
// ---------------------------------------------------------------------------

export class RESOURCE
{
   private qwResource                            : string = "";
   private sName                                 : string = "";
   private sReference                            : string = "";

   Load (pJson: JSON_VALUE) : void
   {
      this.qwResource = pJson.Text ("qwResource");
      this.sName      = pJson.Text ("sName");
      this.sReference = pJson.Text ("sReference");
   }

   Id   () : u64    { return Text_To_Qword (this.qwResource); }
   Name () : string { return this.sName; }

   Reference () : string { return this.sReference; }
}

// ---------------------------------------------------------------------------
// CONTAINER - the container identity (CID). Raw fields plus the two composed
// display names (mirroring CID::DisplayName / MSF::DisplayOrganization). Trust
// is the eSNEEZE_ABI_TRUST integer (compare against the kSNEEZE_ABI_TRUST_*
// constants in the abi module).
// ---------------------------------------------------------------------------

export class CONTAINER
{
   private sContainer                            : string = "";
   private sOrganization                         : string = "";
   private sOrganizationHash                     : string = "";
   private sPersona                              : string = "";
   private sPersonaHash                          : string = "";
   private sFingerprint                          : string = "";
   private eTrust                                : i32    = 0;

   Load (pJson: JSON_VALUE) : void
   {
      this.sContainer        = pJson.Text    ("sContainer");
      this.sOrganization     = pJson.Text    ("sOrganization");
      this.sOrganizationHash = pJson.Text    ("sOrganizationHash");
      this.sPersona          = pJson.Text    ("sPersona");
      this.sPersonaHash      = pJson.Text    ("sPersonaHash");
      this.sFingerprint      = pJson.Text    ("sFingerprint");
      this.eTrust            = pJson.Integer ("eTrust");
   }

   Name             () : string { return this.sContainer; }
   Organization     () : string { return this.sOrganization; }
   OrganizationHash () : string { return this.sOrganizationHash; }
   Persona          () : string { return this.sPersona; }
   PersonaHash      () : string { return this.sPersonaHash; }
   Fingerprint      () : string { return this.sFingerprint; }
   Trust            () : i32    { return this.eTrust; }

   // Friendly container name, composed guest-side like CID::DisplayName: the
   // friendly organization (or its hash, below the expired-trust threshold)
   // joined to the container name.
   DisplayName () : string
   {
      let sOrg = this.eTrust >= kSNEEZE_ABI_TRUST_EXPIRED ? this.sOrganization : this.sOrganizationHash;

      return sOrg + "/" + this.sContainer;
   }

   // Friendly organization name, composed guest-side like MSF::DisplayOrganization:
   // the friendly name once the chain is trusted-or-expired, else the hash.
   DisplayOrganization () : string
   {
      let sResult = "";

      if (this.eTrust >= kSNEEZE_ABI_TRUST_EXPIRED)
      {
         sResult = this.sOrganization;
      }
      else
      {
         sResult = this.sOrganizationHash;
      }

      return sResult;
   }
}

// ---------------------------------------------------------------------------
// SIGNATURE - the MSF verification result.
// ---------------------------------------------------------------------------

export class SIGNATURE
{
   private sAlgorithm                            : string = "";
   private bSignatureValid                       : bool   = false;
   private bChainTrusted                         : bool   = false;
   private bChainExpired                         : bool   = false;

   Load (pJson: JSON_VALUE) : void
   {
      this.sAlgorithm      = pJson.Text    ("sAlgorithm");
      this.bSignatureValid = pJson.Boolean ("bSignatureValid");
      this.bChainTrusted   = pJson.Boolean ("bChainTrusted");
      this.bChainExpired   = pJson.Boolean ("bChainExpired");
   }

   Algorithm      () : string { return this.sAlgorithm; }
   IsValid        () : bool   { return this.bSignatureValid; }
   IsChainTrusted () : bool   { return this.bChainTrusted; }
   IsChainExpired () : bool   { return this.bChainExpired; }
}

// ---------------------------------------------------------------------------
// AGENT - host-supplied identity (navigator analog).
// ---------------------------------------------------------------------------

export class AGENT
{
   private sBrowser_Name                         : string = "";
   private sBrowser_Version                      : string = "";
   private sEngine_Name                          : string = "";
   private sEngine_Version                       : string = "";
   private sPlatform                             : string = "";
   private sLanguage                             : string = "";

   Load (pJson: JSON_VALUE) : void
   {
      this.sBrowser_Name    = pJson.Text ("sBrowser_Name");
      this.sBrowser_Version = pJson.Text ("sBrowser_Version");
      this.sEngine_Name     = pJson.Text ("sEngine_Name");
      this.sEngine_Version  = pJson.Text ("sEngine_Version");
      this.sPlatform        = pJson.Text ("sPlatform");
      this.sLanguage        = pJson.Text ("sLanguage");
   }

   Browser_Name    () : string { return this.sBrowser_Name; }
   Browser_Version () : string { return this.sBrowser_Version; }
   Engine_Name     () : string { return this.sEngine_Name; }
   Engine_Version  () : string { return this.sEngine_Version; }
   Platform        () : string { return this.sPlatform; }
   Language        () : string { return this.sLanguage; }
}

// ---------------------------------------------------------------------------
// SERVICE - a declared service: name/type/endpoint plus the module names it uses.
// ---------------------------------------------------------------------------

export class SERVICE
{
   private sName                                 : string        = "";
   private sType                                 : string        = "";
   private sEndpoint                             : string        = "";
   private aModules                              : Array<string> = new Array<string> ();

   Load (pJson: JSON_VALUE) : void
   {
      this.sName     = pJson.Text ("sName");
      this.sType     = pJson.Text ("sType");
      this.sEndpoint = pJson.Text ("sEndpoint");
      this.aModules  = new Array<string> ();

      let pModules = pJson.Member ("aModules");

      for (let nIz = 0; nIz < pModules.Count (); nIz++)
      {
         this.aModules.push (pModules.At (nIz).Self_Text ());
      }
   }

   Name     () : string        { return this.sName; }
   Type     () : string        { return this.sType; }
   Endpoint () : string        { return this.sEndpoint; }
   Modules  () : Array<string> { return this.aModules; }
}

// ---------------------------------------------------------------------------
// MODULE - a declared wasm module (url + SRI hash).
// ---------------------------------------------------------------------------

export class MODULE
{
   private sUrl                                  : string = "";
   private sHash                                 : string = "";

   Load (pJson: JSON_VALUE) : void
   {
      this.sUrl  = pJson.Text ("sUrl");
      this.sHash = pJson.Text ("sHash");
   }

   Url  () : string { return this.sUrl; }
   Hash () : string { return this.sHash; }
}

// ---------------------------------------------------------------------------
// LOCATION - a URL, split into its parts. Derived from RESOURCE.sReference at
// Open (FABRIC::Location), but also constructable directly (LOCATION::New) so it
// doubles as a general URL parser, like the web's URL class. Read-only getters
// mirror the web location: Href / Protocol / Host / Pathname / Origin.
// ---------------------------------------------------------------------------

export class LOCATION
{
   private sHref                                 : string = "";
   private sProtocol                             : string = "";
   private sHost                                 : string = "";
   private sPathname                             : string = "";

   static New (sUrl: string) : LOCATION
   {
      let pLocation = new LOCATION ();

      let sProtocol = "";
      let sHost     = "";
      let sPathname = "/";
      let sRest     = "";

      let nScheme = sUrl.indexOf ("://");

      if (nScheme >= 0)
      {
         sProtocol = sUrl.substring (0, nScheme) + ":";
         sRest     = sUrl.substring (nScheme + 3);
      }

      if (sProtocol.length == 0)
      {
         sPathname = sUrl;
      }
      else
      {
         let nPath = sRest.indexOf ("/");

         if (nPath >= 0)
         {
            sHost     = sRest.substring (0, nPath);
            sPathname = sRest.substring (nPath);
         }
         else
         {
            sHost = sRest;
         }
      }

      pLocation.sHref     = sUrl;
      pLocation.sProtocol = sProtocol;
      pLocation.sHost     = sHost;
      pLocation.sPathname = sPathname;

      return pLocation;
   }

   Href     () : string { return this.sHref; }
   Protocol () : string { return this.sProtocol; }
   Host     () : string { return this.sHost; }
   Pathname () : string { return this.sPathname; }

   // Scheme + host, e.g. "https://cdn.rp1.com". Empty when there is no scheme.
   Origin () : string
   {
      let sResult = "";

      if (this.sProtocol.length != 0)
      {
         sResult = this.sProtocol + "//" + this.sHost;
      }

      return sResult;
   }
}

// ---------------------------------------------------------------------------
// SNAPSHOT_DATA - the whole Open snapshot parsed into owned records. Module-
// internal: FABRIC hands out its sections; a module never sees this aggregate or
// the raw JSON. Section field names match the pushed JSON keys.
// ---------------------------------------------------------------------------

export class SNAPSHOT_DATA
{
   Resource                                      : RESOURCE       = new RESOURCE ();
   Container                                     : CONTAINER      = new CONTAINER ();
   Signature                                     : SIGNATURE      = new SIGNATURE ();
   Agent                                         : AGENT          = new AGENT ();
   Services                                      : Array<SERVICE> = new Array<SERVICE> ();
   Modules                                       : Array<MODULE>  = new Array<MODULE> ();

   Load (pJson: JSON_VALUE) : void
   {
      this.Resource.Load  (pJson.Member ("Resource"));
      this.Container.Load (pJson.Member ("Container"));
      this.Signature.Load (pJson.Member ("Signature"));
      this.Agent.Load     (pJson.Member ("Agent"));

      let pServices = pJson.Member ("Services");

      for (let nIz = 0; nIz < pServices.Count (); nIz++)
      {
         let pService = new SERVICE ();

         pService.Load (pServices.At (nIz));
         this.Services.push (pService);
      }

      let pModules = pJson.Member ("Modules");

      for (let nIz = 0; nIz < pModules.Count (); nIz++)
      {
         let pModule = new MODULE ();

         pModule.Load (pModules.At (nIz));
         this.Modules.push (pModule);
      }
   }
}

// ---------------------------------------------------------------------------
// SNAPSHOT - the immutable blob the engine pushes at Open. Internal plumbing:
// the engine synthesizes a JSON document of fixed-shape sections, copies it into
// guest memory via the Alloc handshake, and hands the generated Open its
// (offset, size). Snapshot_Load parses it once into the private SNAPSHOT_STORE
// before user code runs. A module never sees this type; it reads the parsed
// data through the typed FABRIC views (Location/Resource/Signature/Agent/
// Container). The raw bytes are valid only for the duration of the generated
// Open - the engine frees the guest block as soon as Open returns.
// ---------------------------------------------------------------------------

export class SNAPSHOT
{
   private m_nOffset : u32;
   private m_nLength : u32;

   constructor (nOffset: u32, nLength: u32)
   {
      this.m_nOffset = nOffset;
      this.m_nLength = nLength;
   }

   static From_Raw (nOffset: i32, nSize: i32) : SNAPSHOT
   {
      return new SNAPSHOT (<u32>nOffset, <u32>nSize);
   }

   Text () : string
   {
      let sText = "";

      if (this.m_nLength != 0)
      {
         sText = String.UTF8.decodeUnsafe (<usize>this.m_nOffset, <usize>this.m_nLength);
      }

      return sText;
   }

   Parse () : SNAPSHOT_DATA
   {
      let pData = new SNAPSHOT_DATA ();

      pData.Load (JSON_READER.Parse (this.Text ()));

      return pData;
   }
}

// ---------------------------------------------------------------------------
// The parsed Open snapshot, held privately for the life of the module instance.
// A module never touches it directly; it reads the typed views off its FABRIC
// (Location/Resource/Signature/Agent/Container). Single-threaded wasm, written
// once by the generated Open before user code runs, read-only thereafter.
// ---------------------------------------------------------------------------

let SNAPSHOT_STORE : SNAPSHOT_DATA | null = null;

export function Snapshot () : SNAPSHOT_DATA
{
   if (SNAPSHOT_STORE == null)
   {
      SNAPSHOT_STORE = new SNAPSHOT_DATA ();
   }

   return SNAPSHOT_STORE!;
}

export function Snapshot_Load (pSnapshot: SNAPSHOT) : void
{
   SNAPSHOT_STORE = pSnapshot.Parse ();
}
