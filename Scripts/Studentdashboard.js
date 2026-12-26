
const API_URL = "http://localhost:5049/api";

const user = JSON.parse(sessionStorage.getItem("loggedInUser"));

let currentExam = null;
let currentQuestions = [];
let currentQuestionIndex = 0;
let selectedAnswers = [];
let studentExams = [];

// Check authentication
if (!user || user.role !== "student") {
    window.location.href = "Sign in.html";
} else {
    loadStudentDashboard();
}

// Load dashboard data
async function loadStudentDashboard() {
    try {
        const [studentResponse, examsResponse] = await Promise.all([
            fetch(`${API_URL}/Students/${user.studentId}/courses`),
            fetch(`${API_URL}/Students/${user.studentId}/exams`)
        ]);

        if (!studentResponse.ok || !examsResponse.ok) {
            throw new Error("Failed to load dashboard data.");
        }

        const student = await studentResponse.json();
        studentExams = await examsResponse.json();

        displayStudentInfo(student);
        displayCourses(student.courses);
        displayExams(studentExams);
        displayStatistics(student.courses);

    } catch (error) {
        console.error(error);
        alert("Unable to load your dashboard.");
    }
}

// Display student profile
function displayStudentInfo(student) {
    document.getElementById("welcomeMessage").textContent =
        `Welcome back, ${student.fname}! 👋`;

    document.getElementById("studentName").textContent =
        `${student.fname} ${student.lname}`;

    document.getElementById("studentAvatar").textContent =
        student.fname.charAt(0) + student.lname.charAt(0);

    document.getElementById("studentId").textContent = student.studentId;
    document.getElementById("studentEmail").textContent = student.email;

    document.getElementById("studentPhone").textContent =
        student.phone || "Not provided";

    document.getElementById("studentDepartment").textContent =
        student.department || "Not specified";
}

// Display enrolled courses
function displayCourses(courses) {
    const container = document.getElementById("coursesContainer");

    container.innerHTML = "";

    if (!courses || courses.length === 0) {
        container.textContent = "You are not enrolled in any courses yet.";
        return;
    }

    courses.forEach(function(course) {
        const card = document.createElement("div");
        card.className = "course-card";

        const title = document.createElement("h3");
        title.textContent = course.courseName;

        const description = document.createElement("p");
        description.textContent =
            course.description || "No description available.";

        const duration = document.createElement("p");
        duration.textContent =
            `Duration: ${course.duration ?? "Not specified"} hours`;

        card.append(title, description, duration);
        container.appendChild(card);
    });
}

// Display exams
function displayExams(exams) {
    const container = document.getElementById("examsContainer");

    container.innerHTML = "";

    if (!exams || exams.length === 0) {
        container.textContent = "There are no exams available.";
        return;
    }

    exams.forEach(function(exam) {
        const card = document.createElement("div");
        card.className = "exam-card";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = exam.examName;

        const course = document.createElement("p");
        course.textContent = `Course: ${exam.courseName}`;

        const date = document.createElement("p");
        date.textContent =
            `Date: ${new Date(exam.examDate + "T00:00:00").toLocaleDateString()}`;

        const status = document.createElement("span");
        status.className = exam.isCompleted
            ? "status completed"
            : "status available";

        status.textContent = exam.isCompleted
            ? "Completed"
            : "Available";

        details.append(title, course, date, status);
        card.appendChild(details);

        if (!exam.isCompleted) {
            const startButton = document.createElement("button");

            startButton.textContent = "Start Exam";

            startButton.addEventListener("click", function() {
                startExam(exam);
            });

            card.appendChild(startButton);
        }

        container.appendChild(card);
    });
}

// Display dashboard statistics
function displayStatistics(courses) {
    document.getElementById("courseCount").textContent =
        courses ? courses.length : 0;
}

// Start exam
async function startExam(exam) {
    try {
        const response = await fetch(
            `${API_URL}/Students/${user.studentId}/exams/${exam.examId}/questions`
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load exam.");
        }

        if (!Array.isArray(data) || data.length !== 10) {
            throw new Error("The exam must contain exactly 10 questions.");
        }

        currentExam = exam;
        currentQuestions = data;
        currentQuestionIndex = 0;
        selectedAnswers = new Array(data.length).fill(null);

        document.getElementById("examTitle").textContent =
            exam.examName;

        document.getElementById("examDetails").textContent =
            `${exam.courseName} - ${currentQuestions.length} Questions`;

        document.getElementById("examResult").textContent = "";

        document.getElementById("examForm").reset();
        document.getElementById("examForm").style.display = "block";

        displayExamQuestions();

        document.getElementById("examModal").style.display = "flex";

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// Display one question at a time
function displayExamQuestions() {
    const container = document.getElementById("examQuestions");

    container.innerHTML = "";

    const question = currentQuestions[currentQuestionIndex];

    const questionCard = document.createElement("div");
    questionCard.className = "question-card";

    const title = document.createElement("h3");
    title.textContent =
        `${currentQuestionIndex + 1}. ${question.content}`;

    questionCard.appendChild(title);

    question.options.forEach(function(option) {
        const label = document.createElement("label");

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = "currentQuestion";
        radio.value = option.optionId;

        // Restore previously selected answer
        radio.checked =
            selectedAnswers[currentQuestionIndex] === option.optionId;

        radio.addEventListener("change", function() {
            selectedAnswers[currentQuestionIndex] = option.optionId;
        });

        label.append(
            radio,
            document.createTextNode(` ${option.content}`)
        );

        questionCard.appendChild(label);
    });

    container.appendChild(questionCard);

    // Update question progress
    document.getElementById("questionProgress").textContent =
        `Question ${currentQuestionIndex + 1} of ${currentQuestions.length}`;

    // Previous button
    document.getElementById("prevQuestion").disabled =
        currentQuestionIndex === 0;

    // Show Next or Submit depending on current question
    const isLastQuestion =
        currentQuestionIndex === currentQuestions.length - 1;

    document.getElementById("nextQuestion").style.display =
        isLastQuestion ? "none" : "inline-block";

    document.getElementById("submitExam").style.display =
        isLastQuestion ? "inline-block" : "none";
}

// Next question
document.getElementById("nextQuestion").addEventListener("click", function() {
    if (selectedAnswers[currentQuestionIndex] == null) {
        alert("Please select an answer before continuing.");
        return;
    }

    if (currentQuestionIndex < currentQuestions.length - 1) {
        currentQuestionIndex++;
        displayExamQuestions();
    }
});

// Previous question
document.getElementById("prevQuestion").addEventListener("click", function() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        displayExamQuestions();
    }
});

// Submit exam
document.getElementById("examForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    if (!currentExam) return;

    // Ensure every question has an answer
    if (selectedAnswers.some(answer => answer === null)) {
        alert("Please answer all questions before submitting.");
        return;
    }

    const answers = selectedAnswers;

    const submitButton = document.getElementById("submitExam");
    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    try {
        const response = await fetch(
            `${API_URL}/Students/${user.studentId}/exams/${currentExam.examId}/submit`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ answers })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Exam submission failed.");
        }

        // Hide the exam form
        document.getElementById("examForm").style.display = "none";

        // Display result
        const result = document.getElementById("examResult");

        result.innerHTML = `
            <h3>Exam Submitted Successfully!</h3>
            <p>Your Score: ${data.score} / ${data.totalQuestions}</p>
            <p>Percentage: ${data.percentage}%</p>
        `;

        // Update exam status
        const submittedExam = studentExams.find(
            exam => exam.examId === currentExam.examId
        );

        if (submittedExam) {
            submittedExam.isCompleted = true;
        }

        displayExams(studentExams);

    } catch (error) {
        console.error(error);
        alert(error.message);

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Submit Exam";
    }
});

// Close exam modal
document.getElementById("closeExam").addEventListener("click", function() {
    document.getElementById("examModal").style.display = "none";

    document.getElementById("examForm").reset();
    document.getElementById("examForm").style.display = "block";

    document.getElementById("examResult").textContent = "";

    currentExam = null;
    currentQuestions = [];
    currentQuestionIndex = 0;
    selectedAnswers = [];
});

// Sign out
document.getElementById("logout").addEventListener("click", function(e) {
    e.preventDefault();

    sessionStorage.removeItem("loggedInUser");

    window.location.href = "Sign in.html";
});
