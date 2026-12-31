# Keeping Models

## Current Model

JSBeam keeps the model you are working on in your browser, so it is still there after you reload the
page or close the browser. It is replaced when you start or open another one. If it has unsaved
changes, JSBeam asks first.

The name of the model is displayed at the top right, together with a note if there are unsaved
changes.

## Stored Models

{icon:save} or {menu:save} stores the model under a name in your browser. If it has been stored
before, it is updated. {menu:save-as} stores it under another name.

{icon:open}, {menu:open} or a click on the name of the model shows all stored models. There, you can
open, rename and delete them.

![The list of stored models](images/stored-models.png)

> **Caution:** Stored models exist only in this browser on this computer. They are lost if you delete
> the browser's data for this website. Download the models you want to keep.

*Download all* gives you all stored models in a single zip file.

## Files

{icon:download-json} or {menu:download-json} writes the model to a file, for example as a backup or to
pass it on. {menu:download-json-gz} makes the file smaller.

{icon:upload} or {menu:upload} opens a model file. It is only stored in your browser when you save it.

Files contain the model without its results and without the settings described in
[Settings](settings.md).

## Files from JBeam

JSBeam and JBeam 4.1 can read each other's JSON files (`.json` and `.json.gz`).

JSBeam cannot read the older `.jbm` files. Open them in JBeam 4.1 and save them as a JSON file.
