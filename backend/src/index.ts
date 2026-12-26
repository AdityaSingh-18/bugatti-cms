import Fastify from "fastify";

// Initialize Fastify
const app = Fastify({
    logger: {
        level: "info",
        redact: [
            "req.headers.authorization",
            "req.headers.cookie",
            "res.headers['set-cookie']",
            "req.body.password",
            "req.body.currentPassword",
            "req.body.newPassword",
        ],
    },
});

// Register application routes and middleware
app.register(async (instance) => {
    instance.log.info("Initializing Bugatti CMS application.");

    const { buildApp } = await import("./buildApp.js");

    buildApp(instance);

    instance.log.info("Application routes registered.");
});

// Start backend server
app.listen({
    port: Number(process.env.PORT ?? 3000),
}, (error, address) => {
    if (error) {
        const safeMessage =
            error.message.startsWith("BETTER_AUTH_URL ") ||
            error.message.startsWith("FRONTEND_URL ") ||
            error.message.startsWith("DATABASE_URL ") ||
            error.message.startsWith("BETTER_AUTH_SECRET ")
                ? error.message
                : undefined;

        app.log.error({
            errorName: error.name,
            errorCode: "code" in error
                ? error.code
                : undefined,
            message: safeMessage,
            location: error.stack
                ?.split("\n")
                .filter((line) => line.trim().startsWith("at "))
                .slice(0, 5),
        }, "Unable to initialize Bugatti CMS backend.");

        throw error;
    }

    app.log.info({
        address,
    }, "Bugatti CMS backend started successfully.");
});
