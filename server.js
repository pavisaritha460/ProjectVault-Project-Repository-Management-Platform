const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Project = require("./models/Project");

require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config();

const express = require("express");
const path = require("path");
const mongoose = require("mongoose");

const app = express();
const PORT = 3000;

app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

mongoose.connect(process.env.MONGO_URI)
    .then(() => {
        console.log("MongoDB connected successfully");
    })
    .catch((error) => {
        console.log("MongoDB connection failed");
        console.log(error.message);
    });


// ================= TEST =================

app.get("/api/test", (req, res) => {

    res.json({
        message: "ProjectVault API is working"
    });

});


// ================= REGISTER =================

app.post("/api/register", async (req, res) => {

    try {

        const {
            name,
            email,
            password
        } = req.body;

        const existingUser = await User.findOne({
            email: email
        });

        if (existingUser) {

            return res.status(400).json({
                message: "Email already registered"
            });

        }

        const hashedPassword = await bcrypt.hash(
            password,
            10
        );

        const newUser = new User({
            name: name,
            email: email,
            password: hashedPassword
        });

        await newUser.save();

        res.status(201).json({
            message: "Registration successful!"
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Registration failed"
        });

    }

});


// ================= LOGIN =================

app.post("/api/login", async (req, res) => {

    try {

        const {
            email,
            password
        } = req.body;

        const user = await User.findOne({
            email: email
        });

        if (!user) {

            return res.status(400).json({
                message: "Invalid email or password"
            });

        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {

            return res.status(400).json({
                message: "Invalid email or password"
            });

        }

        res.status(200).json({

            message: "Login successful!",

            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Login failed"
        });

    }

});

// ================= GET PROFILE =================

app.get("/api/profile/:userId", async (req, res) => {

    try {

        const user = await User.findById(req.params.userId)
            .select("-password");

        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }

        res.status(200).json(user);

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to load profile"
        });

    }

});


// ================= UPDATE PROFILE =================

app.put("/api/profile/:userId", async (req, res) => {

    try {

        const {
            name,
            email,
            phone,
            college,
            course,
            year,
            skills,
            bio,
            github,
            linkedin
        } = req.body;


        if (!name || name.trim().length < 2) {

            return res.status(400).json({
                message: "Name must contain at least 2 characters"
            });

        }


        const namePattern = /^[A-Za-z ]+$/;

        if (!namePattern.test(name.trim())) {

            return res.status(400).json({
                message: "Name can contain only letters and spaces"
            });

        }


        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {

            return res.status(400).json({
                message: "Enter a valid email address"
            });

        }


        if (phone && !/^[0-9]{10}$/.test(phone)) {

            return res.status(400).json({
                message: "Phone number must contain exactly 10 digits"
            });

        }


        if (!college || college.trim().length < 2) {

            return res.status(400).json({
                message: "College name is required"
            });

        }


        if (!course || course.trim().length < 2) {

            return res.status(400).json({
                message: "Course is required"
            });

        }


        if (!year) {

            return res.status(400).json({
                message: "Year is required"
            });

        }


        if (!skills || skills.trim().length < 2) {

            return res.status(400).json({
                message: "Please enter at least one skill"
            });

        }


        if (bio && bio.length > 500) {

            return res.status(400).json({
                message: "Bio must be less than 500 characters"
            });

        }


        if (github && !github.startsWith("https://github.com/")) {

            return res.status(400).json({
                message: "Enter a valid GitHub URL"
            });

        }


        if (linkedin && !linkedin.startsWith("https://www.linkedin.com/")) {

            return res.status(400).json({
                message: "Enter a valid LinkedIn URL"
            });

        }


        const existingEmail = await User.findOne({

            email: email,

            _id: {
                $ne: req.params.userId
            }

        });


        if (existingEmail) {

            return res.status(400).json({
                message: "Email is already used by another account"
            });

        }


        const updatedUser = await User.findByIdAndUpdate(

            req.params.userId,

            {
                name: name.trim(),
                email: email.trim(),
                phone: phone ? phone.trim() : "",
                college: college.trim(),
                course: course.trim(),
                year: year,
                skills: skills.trim(),
                bio: bio ? bio.trim() : "",
                github: github ? github.trim() : "",
                linkedin: linkedin ? linkedin.trim() : ""
            },

            {
                new: true,
                runValidators: true
            }

        ).select("-password");


        if (!updatedUser) {

            return res.status(404).json({
                message: "User not found"
            });

        }


        res.status(200).json({

            message: "Profile updated successfully!",

            user: updatedUser

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to update profile"
        });

    }

});


// ================= CHANGE PASSWORD =================

app.put("/api/profile/:userId/password", async (req, res) => {

    try {

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;


        if (!currentPassword || !newPassword || !confirmPassword) {

            return res.status(400).json({
                message: "All password fields are required"
            });

        }


        if (newPassword !== confirmPassword) {

            return res.status(400).json({
                message: "New passwords do not match"
            });

        }


        if (newPassword.length < 8) {

            return res.status(400).json({
                message: "New password must contain at least 8 characters"
            });

        }


        const user = await User.findById(
            req.params.userId
        );


        if (!user) {

            return res.status(404).json({
                message: "User not found"
            });

        }


        const passwordMatch = await bcrypt.compare(

            currentPassword,

            user.password

        );


        if (!passwordMatch) {

            return res.status(400).json({
                message: "Current password is incorrect"
            });

        }


        const hashedPassword = await bcrypt.hash(

            newPassword,

            10

        );


        user.password = hashedPassword;

        await user.save();


        res.status(200).json({

            message: "Password changed successfully!"

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({

            message: "Failed to change password"

        });

    }

});

// ================= ADD PROJECT =================

app.post("/api/projects", async (req, res) => {

    try {

        const {
            title,
            description,
            technology,
            reason,
            owner,
            category,
            tags
        } = req.body;

        const project = new Project({

            title: title,

            description: description,

            technology: technology,

            reason: reason,

            owner: owner,

            category: category || "Other",

            tags: tags || []

        });

        await project.save();

        res.status(201).json({

            message: "Project added to ProjectVault!",

            project: project

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to add project"
        });

    }

});


// ================= GET ALL PROJECTS =================

app.get("/api/projects", async (req, res) => {

    try {

        const projects = await Project.find()
            .populate("owner", "name email")
            .populate("resurrectedBy", "name email")
            .sort({ createdAt: -1 });

        res.status(200).json(projects);

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch projects"
        });

    }

});


// ================= GET ONE PROJECT =================

app.get("/api/projects/:id", async (req, res) => {

    try {

        const project = await Project.findById(req.params.id)
            .populate("owner", "name email")
            .populate("resurrectedBy", "name email");

        if (!project) {

            return res.status(404).json({
                message: "Project not found"
            });

        }

        res.status(200).json(project);

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch project"
        });

    }

});


// ================= RESURRECT PROJECT =================

app.put("/api/projects/:id/resurrect", async (req, res) => {

    try {

        const {
            userId
        } = req.body;

        const project = await Project.findById(
            req.params.id
        );

        if (!project) {

            return res.status(404).json({
                message: "Project not found"
            });

        }

        if (project.status === "Resurrected") {

            return res.status(400).json({
                message: "Project is already resurrected"
            });

        }

        project.status = "Resurrected";

        project.resurrectedBy = userId;

        await project.save();

        res.status(200).json({

            message: "Project resurrected successfully!",

            project: project

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to resurrect project"
        });

    }

});


// ================= MY PROJECTS =================

app.get("/api/my-projects/:userId", async (req, res) => {

    try {

        const userId = req.params.userId;

        const ownedProjects = await Project.find({

            owner: userId

        })
        .populate("owner", "name email")
        .populate("resurrectedBy", "name email")
        .sort({ createdAt: -1 });


        const resurrectedProjects = await Project.find({

            resurrectedBy: userId

        })
        .populate("owner", "name email")
        .populate("resurrectedBy", "name email")
        .sort({ createdAt: -1 });


        res.status(200).json({

            ownedProjects: ownedProjects,

            resurrectedProjects: resurrectedProjects

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to fetch your projects"
        });

    }

});


// ================= DELETE PROJECT =================

app.delete("/api/projects/:id", async (req, res) => {

    try {

        const project = await Project.findById(
            req.params.id
        );

        if (!project) {

            return res.status(404).json({
                message: "Project not found"
            });

        }

        await Project.findByIdAndDelete(
            req.params.id
        );

        res.status(200).json({

            message: "Project deleted successfully!"

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to delete project"
        });

    }

});


// ================= UPDATE PROJECT =================

app.put("/api/projects/:id", async (req, res) => {

    try {

        const {
            title,
            description,
            technology,
            reason,
            category,
            tags
        } = req.body;

        const project = await Project.findByIdAndUpdate(

            req.params.id,

            {
                title: title,

                description: description,

                technology: technology,

                reason: reason,

                category: category,

                tags: tags

            },

            {
                new: true,
                runValidators: true
            }

        );

        if (!project) {

            return res.status(404).json({
                message: "Project not found"
            });

        }

        res.status(200).json({

            message: "Project updated successfully!",

            project: project

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to update project"
        });

    }

});


// ================= PROJECT STATISTICS =================

app.get("/api/project-stats", async (req, res) => {

    try {

        const total = await Project.countDocuments();

        const abandoned = await Project.countDocuments({
            status: "Abandoned"
        });

        const resurrected = await Project.countDocuments({
            status: "Resurrected"
        });

        res.status(200).json({

            total: total,

            abandoned: abandoned,

            resurrected: resurrected

        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Failed to load statistics"
        });

    }

});


// ================= START SERVER =================

app.listen(PORT, () => {

    console.log(
        "Server running at http://localhost:" + PORT
    );

});