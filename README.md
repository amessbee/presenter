# Presenter

Create a course from this repository using Node 22.13+ and npm on macOS or Linux.

    node create-course.mjs ../graph-ml "Graph Machine Learning" "Dr. Mudassir Shabbir"
    cd ../graph-ml
    npm ci
    npm run dev

Open the URL printed by the server. Use /editor to edit course files. Use
npm run build and npm run present to pair a tablet, and npm run export:pdf
-- 01 to export. Run npm run lecture:new -- 02 "Title" to add a lecture.

A course owns its data/course.json, data/lectures.json, lecture modules,
public lecture assets, and shared feedback and action-item text. Keep its course
ID stable after teaching starts. Custom TSX slides can import from
../../authoring in a lecture directory, or use the individual core and layouts
modules. Optional mathematician profiles use artwork in public/mathematicians.

The course vendors a release tarball and pins its integrity in package-lock.json.
npm ci installs the runtime and links it to that course's data. Edit Presenter
in this repository. To release an update, bump its version, run npm pack
--pack-destination /path/to/course/vendor and install the resulting file in
the course with npm install ./vendor/<tarball>. Run npm run postinstall after
changing the dependency. Commit the archive, manifest and lock in the course.
