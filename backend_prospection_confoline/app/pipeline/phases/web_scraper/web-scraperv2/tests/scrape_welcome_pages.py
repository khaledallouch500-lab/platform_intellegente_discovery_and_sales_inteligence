import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

import asyncio
import logging
from acquisition.scraper1 import run

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)

URLS = [
    "https://www.fusionrm.com/",
    "https://www.viasat.com/",
    "https://raft.ai/",
    "https://www.garrison.com/",
    "https://www.lano.io/",
    "https://www.hiring-hub.com/",
    "https://www.distributed.com/",
    "https://fuel50.com/",
    "https://faculty.ai/",
    "https://cargobeacon.com/",
    "https://www.bioreperia.com/",
    "https://www.spurtherapeutics.com/",
    "https://www.domainex.co.uk/",
    "https://cetasol.com/",
    "https://www.markit.eu/",
    "https://www.viewpoint.com/",
    "https://ct.catapult.org.uk/",
    "https://j4.energy/",
    "https://ueni.com/",
    "https://www.iris.co.uk/",
    "https://www.valerann.com/",
    "https://www.contentful.com/",
    "https://www.appfire.com/",
    "https://seatgeek.com/jobs",
    "https://snoonu.com/",
    "https://feedzai.com/",
    "https://clevertap.com/",
    "https://networkintelligence.ai/",
    "https://viseven.com/",
    "https://lattice.com/",
    "https://mindera.com/",
    "https://www.camunda.com/",
    "https://www.talentsarena.net/",
    "https://autentika.com/",
    "https://www.smilegeniusdental.com/",
    "https://sesamesustainability.com/",
    "https://www.learnerbly.com/",
    "https://www.madkudu.com/",
    "https://gigged.ai/",
    "https://theodi.org/",
    "https://eclear.com/",
    "https://churnzero.com/",
    "https://www.analyticalways.com/",
    "https://linktr.ee/flock.io",
    "https://www.imandra.ai/",
    "https://breathebatteries.com/",
    "https://www.citnowgroup.com/",
    "https://www.changingsocial.com/",
    "https://www.myeasyfarm.com/",
    "https://mthree.com/",
    "https://www.proximagroup.com/",
    "https://www.descartesmauss.ai/",
    "https://celaton.com/",
    "https://zincwork.com/",
    "https://www.virtalis.com/",
    "https://www.boardintelligence.com/",
    "https://www.node4.co.uk/",
    "https://www.instawork.com/",
    "https://www.bullhorn.com/",
    "https://www.elis.com/",
    "https://www.bridewell.com/",
    "https://segment.com/",
    "https://www.infiniteblue.com/",
    "https://www.tidio.com/",
    "https://robinpowered.com/",
    "https://www.teamdynamix.com/",
    "https://www.securly.com/",
    "https://www.bluestacks.com/",
    "https://www.bragi.com/",
    "https://www.canto.com/",
    "https://www.prescienthg.com/",
    "https://www.rqmplus.com/",
    "https://brightskiesinc.com/",
    "https://www.nutanix.com/",
    "https://www.growblocks.com/",
    "https://www.storii.com/",
    "https://www.ospree.io/",
    "https://www.legitify.eu/",
    "https://rivalsense.co/",
    "https://www.deazy.com/",
    "https://beamery.com/",
    "https://www.sapphiresystems.com/",
    "https://www.trianz.com/",
    "https://www.101ways.com/",
    "https://www.version1.com/",
    "https://www.catch.hr/",
    "https://textmine.com/",
    "https://www.driveulu.com/en",
    "https://travelnest.com/",
    "https://www.proactis.com/",
    "https://www.humii.co/demo",
    "https://genieai.co/",
    "https://symbe.co/",
    "https://www.arcusglobal.com/",
    "https://aware7.com/de",
    "https://filament.ai/",
    "https://www.apadmi.com/",
    "https://payfit.com/",
    "https://www.outsized.com/",
    "https://www.cloudcall.com/",
    "https://www.tungstenautomation.com/",
    "https://www.ecsc.co.uk/",
    "https://fountain.com/",
    "https://www.vezeeta.com/",
    "https://bombora.com/",
    "https://cobalt.io/",
    "https://www.servoy.com/",
    "https://clarity.ai/",
    "https://www.ringcentral.com/",
    "https://www.researchgate.net/",
    "https://www.ampeco.com/",
    "https://www.blueridgeglobal.com/",
    "https://www.assystem.com/",
    "https://www.industrydive.com/",
    "https://www.dataart.com/",
    "https://www.parity.io/",
    "https://www.eworker.co/",
    "https://www.grayce.co.uk/",
    "https://www.mti.com/",
    "https://www.beentheredonethat.co/",
    "https://www.bizagi.com/",
    "https://www.endava.com/",
    "https://www.axolbio.com/",
    "https://www.bookingholdings.com/",
    "https://www.idexx.com/",
    "https://www.paloaltonetworks.com/",
    "https://www.thermofisher.com/",
    "https://www.autodesk.com/",
    "https://www.vrtx.com/",
    "https://www.intuit.com/",
    "https://www.zscaler.com/",
    "https://airbnb.com/",
    "https://www.equinix.com/",
    "https://www.sprinklr.com/",
    "https://www.ssctech.com/",
    "https://www.okta.com/",
    "https://www.americantower.com/",
    "https://www.mumsnet.com/",
    "https://www.amgen.com/",
    "https://www.oracle.com/",
    "https://www.supermicro.com/",
    "https://hubspot.com/",
    "https://www.illumina.com/",
    "https://www.fisglobal.com/",
    "https://datadoghq.com/",
    "https://www.salesforce.com/",
    "https://www.waters.com/",
    "https://www.biomarin.com/",
    "https://www.mongodb.com/",
    "https://www.gilead.com/",
    "https://www.veeva.com/",
    "https://www.arista.com/",
    "https://www.adobe.com/",
    "https://emperiavr.com/",
    "https://www.securosys.com/",
    "https://www.polimorphic.com/",
    "https://evervault.com/",
    "https://www.acuitilabs.com/",
    "https://www.amgen.com/",
    "https://www.toucantoco.com/",
    "https://www.netapp.com/",
    "https://www.lightspeedsystems.com/",
    "https://www.lumicks.com/",
    "https://www.snowflake.com/",
    "https://www.thetradedesk.com/",
    "https://www.dynatrace.com/",
    "https://www.alnylam.com/",
    "https://www.boclips.com/",
    "https://gocardless.com/",
    "https://www.zartis.com/",
    "https://www.cambridgecognition.com/",
    "https://www.socitmadvisory.co.uk/",
    "https://litmus.com/",
    "https://www.safetywing.com/",
    "https://neptune.ai/",
    "https://www.chapter2.agency/",
    "https://www.heytempo.com/",
    "https://bslgroup.com/",
    "https://www.oneadvanced.com/",
    "https://www.kainos.com/",
    "https://www.zoneandco.com/",
    "https://www.retailigence.com/",
    "https://www.happiestminds.com/",
    "https://earnix.com/",
    "https://www.twine.net/",
    "https://www.babble.cloud/",
    "https://www.wix.com/",
    "https://www.cequens.com/",
    "https://www.deliveryhero.com/",
    "https://webengage.com/",
    "https://monta.com/",
    "https://www.citiustech.com/",
    "https://www.lucidworks.com/",
    "https://reachdesk.com/",
    "https://www.levelaccess.com/",
    "https://www.hackajob.com/",
    "https://www.jrni.com/",
    "https://www.managementsolutions.com/",
    "https://www.wazoku.com/",
    "https://www.cultureamp.com/",
    "https://feistyjobs.com",
    "https://www.roctechnologies.com/",
    "https://lemongrasscloud.com/",
    "https://www.globus.ai/",
    "https://www.auticon.com/uk",
    "https://www.e-space.com/",
    "https://www.requirementone.com/",
    "https://www.fintilect.com/",
    "https://www.sensei.tech/",
    "https://www.mbopartners.com/",
    "https://www.vermeg.com/",
    "https://www.zerolight.com/",
    "https://1spatial.com/",
    "https://www.fournet.co.uk/",
    "https://kubrickgroup.com/",
    "https://calligo.io/",
    "https://www.csiltd.co.uk/",
    "https://www.redstor.com/",
    "https://www.retail247.com/",
    "https://www.giift.com/",
    "https://www.compusoftgroup.com/",
    "https://www.mumsnet.com/",
]



async def main():
    stats   = {"ok": 0, "fail": 0}
    results = []

    sep = "=" * 60
    print("")
    print(sep)
    print(f"Scraping {len(URLS)} welcome pages...")
    print(sep)
    print("")

    for i, url in enumerate(URLS, 1):
        print(f"[{i:02d}/{len(URLS)}] {url}")
        try:
            result = await run(url)
            if result:
                md_path, method = result
                print(f"        OK [{method}] -> {md_path}")
                print("")
                stats["ok"] += 1
                results.append({"url": url, "md_path": str(md_path), "method": method})
            else:
                print("        FAIL")
                print("")
                stats["fail"] += 1
                results.append({"url": url, "md_path": None, "method": None})
        except Exception as e:
            print(f"        ERREUR : {e}")
            print("")
            stats["fail"] += 1
            results.append({"url": url, "md_path": None, "method": None})

    print(sep)
    print("Termine !")
    print(f"  OK   : {stats['ok']}/{len(URLS)}")
    print(f"  FAIL : {stats['fail']}/{len(URLS)}")
    print("  Fichiers .md dans : output/md/")
    print(sep)
    print("")

    ok_results = [r for r in results if r["md_path"]]
    if ok_results:
        print("Fichiers produits :")
        for r in ok_results:
            print(f"  {r['md_path']}")
    print("")


if __name__ == "__main__":
    asyncio.run(main())