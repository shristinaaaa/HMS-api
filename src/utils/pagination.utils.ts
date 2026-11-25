
interface IPagination {
    currentpage: number;
    perpage: number;
    total: number;
    totalpages: number;
    hasnextpage: boolean;
    haspreviouspage: boolean;
}

export const getpagination = (
    currentpage: number,
    perpage: number,
    total: number
): IPagination => {

    const totalpages = Math.ceil(total / perpage);

    return {
        currentpage,
        perpage,
        total,
        totalpages,
        hasnextpage: currentpage < totalpages,
        haspreviouspage: currentpage > 1,
    };
};
