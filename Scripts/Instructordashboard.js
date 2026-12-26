
var API_URL = "http://localhost:5049/api";

var user = JSON.parse(sessionStorage.getItem("loggedInUser"));

if (user == null || user.role !== "instructor") {
    window.location.href = "sign in.html";
}

var instructor = user.instructor || user;


function getElement(id) {
    return document.getElementById(id);
}

// ========================
// Instructor Profile
// ========================

var fullName = instructor.fname + " " + instructor.lname;
var initials = instructor.fname[0] + instructor.lname[0];

getElement("firstName").textContent = instructor.fname;
getElement("initials").textContent = initials.toUpperCase();
getElement("name").textContent = fullName;
getElement("id").textContent = instructor.instructorId;
getElement("email").textContent = instructor.email;
getElement("phone").textContent = instructor.phone || "N/A";
getElement("salary").textContent = instructor.salary ?? "N/A";


// ========================
// Load Instructor Courses
// ========================

async function loadCourses() {

    var list = getElement("courses");

    list.innerHTML = "<p>Loading courses...</p>";

    try {

        var response = await fetch(
            API_URL + "/Instructors/" + instructor.instructorId + "/courses"
        );

        if (!response.ok) {
            throw new Error("Failed to load courses.");
        }

        var courses = await response.json();

        // Course Count
        getElement("cCount").textContent = courses.length;

        // Total Students
        var totalStudents = 0;

        for (var i = 0; i < courses.length; i++) {
            totalStudents += courses[i].studentsCount;
        }

        getElement("sCount").textContent = totalStudents;

        // Display Courses
        list.innerHTML = "";

        if (courses.length === 0) {
            list.textContent = "You haven't been assigned any courses yet.";
            return;
        }

        for (var i = 0; i < courses.length; i++) {
            list.appendChild(createCourseRow(courses[i]));
        }

    } catch (error) {

        console.error("Courses Error:", error);

        list.textContent = "Unable to load your courses.";
    }
}


// ========================
// Create Course Row
// ========================

function createCourseRow(course) {

    var row = document.createElement("div");
    row.className = "course";

    var info = document.createElement("div");

    var tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "Active";

    var title = document.createElement("h3");
    title.textContent = course.courseName;

    var details = document.createElement("p");
    details.textContent = course.studentsCount + " students";

    info.appendChild(tag);
    info.appendChild(title);
    info.appendChild(details);

    var btn = document.createElement("button");
    btn.className = "btn";
    btn.type = "button";
    btn.textContent = "Generate Exam";

    btn.onclick = function() {
        generateExam(course, btn);
    };

    row.appendChild(info);
    row.appendChild(btn);

    return row;
}


// ========================
// Generate Exam (Temporary)
// ========================


var selectedCourse = null;
var selectedButton = null;

var examDialog = getElement("examDialog");
var examForm = getElement("examForm");

// Open Exam Form
function generateExam(course, btn) {
    selectedCourse = course;
    selectedButton = btn;

    getElement("examCourseName").textContent =
        "Course: " + course.courseName;

    getElement("examName").value =
        course.courseName + " Exam";

    // Set today's date as the default
    var today = new Date();
    var localDate = new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split("T")[0];

    getElement("examDate").value = localDate;
    getElement("examDate").min = localDate;

    examDialog.showModal();
}

// Close Exam Form
getElement("cancelExam").onclick = function() {
    examDialog.close();
};

// Submit Exam Form
examForm.onsubmit = async function(event) {
    event.preventDefault();

    var examName = getElement("examName").value.trim();
    var examDate = getElement("examDate").value;
    var submitBtn = getElement("submitExam");

    if (!selectedCourse || !examName || !examDate) {
        return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Generating...";

    try {
        var response = await fetch(
            API_URL + "/Instructors/" +
            instructor.instructorId +
            "/courses/" +
            selectedCourse.courseId +
            "/exams",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: examName,
                    date: examDate
                })
            }
        );

        var data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Failed to generate exam.");
        }


        examDialog.close();
        examForm.reset();

        showToast(
            'Exam "' + data.examName + '" generated successfully!'
        );

        console.log("Generated Exam:", data);

    } catch (error) {
        console.error("Exam Generation Error:", error);
        showToast(error.message);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Generate Exam";
    }
};



// ========================
// Toast Notification
// ========================

function showToast(msg) {

    var toast = getElement("toast");

    toast.textContent = msg;
    toast.classList.add("show");

    clearTimeout(showToast.timer);

    showToast.timer = setTimeout(function() {
        toast.classList.remove("show");
    }, 3000);
}


// ========================
// Logout
// ========================

getElement("logout").onclick = function() {
    sessionStorage.removeItem("loggedInUser");
};


// ========================
// Initialize Dashboard
// ========================

loadCourses();
