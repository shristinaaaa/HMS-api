
//* format date
const formatDate = (date: NativeDate) => {
    return new Date(date).toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

export const generateAccountCreatedHtml = ({
    full_name,
    email,
    created_at,
    user_agent = "unknown",
}: {
    full_name: string;
    email: string;
    created_at: NativeDate;
    user_agent?: string;
}) => {

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>

    <body style="
        margin: 0;
        padding: 0;
        background-color: #f5f5f5;
        font-family: Arial, Helvetica, sans-serif;
    ">

        <div style="
            max-width: 600px;
            margin: 30px auto;
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        ">

            <!-- Header -->
            <div style="
                background-color: #42A5F5;
                padding: 30px 20px;
                text-align: center;
                color: #ffffff;
            ">
                <h1 style="margin: 0; font-size: 28px;">
                    Account Created!
                </h1>

                <p style="margin: 10px 0 0; font-size: 14px;">
                    Welcome to our Hospital Management System
                </p>
            </div>

            <!-- Body -->
            <div style="padding: 30px; color: #333333;">

                <h2 style="font-size: 21px;">
                    Hello ${full_name},
                </h2>

                <p style="
                    font-size: 15px;
                    line-height: 1.6;
                    color: #555555;
                ">
                    Your account has been successfully created.
                    We're glad to have you with us!
                </p>

                <!-- Account Details -->
                <div style="
                    background-color: #E3F2FD;
                    border-left: 4px solid #42A5F5;
                    padding: 20px;
                    margin: 25px 0;
                    border-radius: 6px;
                ">

                    <h3 style="
                        margin-top: 0;
                        color: #42A5F5;
                    ">
                        Account Details
                    </h3>

                    <p><strong>Name:</strong> ${full_name}</p>

                    <p><strong>Email:</strong> ${email}</p>

                    <p><strong>Created At:</strong> ${formatDate(created_at)}</p>

                    <p><strong>Device / Browser:</strong> ${user_agent}</p>

                </div>

                <p style="
                    font-size: 14px;
                    line-height: 1.6;
                    color: #555555;
                ">
                    If you did not create this account, please contact
                    our support team immediately.
                </p>

                <p style="margin-top: 30px;">
                    Best Regards,<br>
                    <strong style="color: #42A5F5;">
                        Hospital Management System
                    </strong>
                </p>

            </div>

            <!-- Footer -->
            <div style="
                background-color: #fafafa;
                padding: 18px;
                text-align: center;
                border-top: 1px solid #eeeeee;
            ">
                <p style="
                    margin: 0;
                    font-size: 12px;
                    color: #999999;
                ">
                    © ${new Date().getFullYear()} Hospital Management System.
                    All rights reserved.
                </p>
            </div>

        </div>

    </body>
    </html>
    `;

    return html;
};


export const generateLoginDetectedHtml = ({
    full_name,
    email,
    login_at,
    user_agent = "unknown",
}: {
    full_name: string;
    email: string;
    login_at: NativeDate;
    user_agent?: string;
}) => {

    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>

    <body style="
        margin: 0;
        padding: 0;
        background-color: #f5f5f5;
        font-family: Arial, Helvetica, sans-serif;
    ">

        <div style="
            max-width: 600px;
            margin: 30px auto;
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0,0,0,0.08);
        ">

            <!-- Header -->
            <div style="
                background-color: #43A047;
                padding: 30px 20px;
                text-align: center;
                color: #ffffff;
            ">
                <h1 style="margin: 0; font-size: 28px;">
                    New Login Detected
                </h1>

                <p style="margin: 10px 0 0; font-size: 14px;">
                    Security notification for your account
                </p>
            </div>

            <!-- Body -->
            <div style="padding: 30px; color: #333333;">

                <h2 style="font-size: 21px;">
                    Hello ${full_name},
                </h2>

                <p style="
                    font-size: 15px;
                    line-height: 1.6;
                    color: #555555;
                ">
                    We detected a new login to your Hospital Management
                    System account. Here are the details of this login:
                </p>

                <!-- Login Details -->
                <div style="
                    background-color: #E8F5E9;
                    border-left: 4px solid #43A047;
                    padding: 20px;
                    margin: 25px 0;
                    border-radius: 6px;
                ">

                    <h3 style="
                        margin-top: 0;
                        color: #43A047;
                    ">
                        Login Details
                    </h3>

                    <p><strong>Name:</strong> ${full_name}</p>

                    <p><strong>Email:</strong> ${email}</p>

                    <p><strong>Login Date & Time:</strong> ${formatDate(login_at)}</p>

                    <p><strong>Device / Browser:</strong> ${user_agent}</p>

                </div>

                <p style="
                    font-size: 15px;
                    line-height: 1.6;
                    color: #555555;
                ">
                    <strong>Was this you?</strong>
                    If you recognize this activity, no further action
                    is required.
                </p>

                <div style="
                    background-color: #E8F5E9;
                    padding: 15px;
                    border-radius: 6px;
                    margin-top: 20px;
                ">
                    <p style="
                        margin: 0;
                        font-size: 14px;
                        line-height: 1.6;
                        color: #2E7D32;
                    ">
                        <strong>Didn't recognize this login?</strong>
                        Please change your password immediately and
                        contact our support team if you suspect
                        unauthorized access.
                    </p>
                </div>

                <p style="margin-top: 30px;">
                    Best Regards,<br>
                    <strong style="color: #43A047;">
                        Hospital Management System
                    </strong>
                </p>

            </div>

            <!-- Footer -->
            <div style="
                background-color: #fafafa;
                padding: 18px;
                text-align: center;
                border-top: 1px solid #eeeeee;
            ">
                <p style="
                    margin: 0;
                    font-size: 12px;
                    color: #999999;
                ">
                    © ${new Date().getFullYear()} Hospital Management System.
                    All rights reserved.
                </p>
            </div>

        </div>

    </body>
    </html>
    `;

    return html;
};

//forgot password send otp

//change email send otp
