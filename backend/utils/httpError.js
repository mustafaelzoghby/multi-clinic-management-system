// One place that turns a caught error into a safe JSON response.
// The real error is logged on the server only; clients never see raw error.message.
export const errorToResponse = (error) => {
    if (error && error.name === 'ValidationError') {
        return { status: 400, message: 'Invalid data' }
    }
    if (error && error.name === 'CastError') {
        return { status: 400, message: 'Invalid id or value' }
    }
    if (error && error.code === 11000) {
        return { status: 409, message: 'Already exists' }
    }
    return { status: 500, message: 'Something went wrong, please try again' }
}

export const sendError = (res, error) => {
    console.error(error)
    const { status, message } = errorToResponse(error)
    return res.status(status).json({ success: false, message })
}
